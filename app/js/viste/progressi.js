import { S, salvaKv, salvaMisura, misuraDi, ultimaMisura } from '../stato.js';
import { html, num, perCampo, numeroTra, giorno, piuGiorni, giorniTra, lunedi, dataBreve, dataPiena, somma, media, durata, passo, arrotonda } from '../util.js';
import { GRUPPI, nomeEs } from '../scheda.js';
import * as P from '../progressione.js';
import { mediaMobile } from '../nutrizione.js';
import { in3d, palco, aggiornaPalco, voltaPalco } from '../3d/palco.js';
import { azioni, campi, viste, disegna, apriFoglio, chiudiFoglio, messaggio, vuoto, segmenti, campoTesto } from '../ui.js';
import { icona } from '../icone.js';
import { graficoLinea, graficoBarre } from '../grafici.js';
import { totaliDi, valutaAdeguamento } from '../piano.js';

let sezione = 'corpo', esercizio = null, settimana = 0;
const settimane = (n) => { const l = lunedi(giorno()); return Array.from({ length: n }, (_, i) => piuGiorni(l, -7 * (n - 1 - i))); };
viste.progressi = () => ({ titolo: 'Progressi', corpo: html`${in3d('corpo') ? figura() : ''}${riepilogo()}${segmenti('sezione', [['corpo', 'Corpo'], ['cibo', 'Cibo'], ['forza', 'Forza'], ['cardio', 'Cardio']], sezione, 'Sezione')}${{ corpo, cibo, forza, cardio }[sezione]()}` });
azioni.sezione = (b, d) => { sezione = d.v; disegna(); };

// ---------- Corpo in 3D ----------
let muscolo = 'petto';
const muscoliSettimana = () => P.settimanaMuscoli(S.sedute, S.kv.scheda, Object.keys(GRUPPI));
const quante = (m) => (m.previste ? `${m.fatte} di ${m.previste} serie` : m.fatte === 1 ? '1 serie' : `${m.fatte} serie`);
const cartaMuscolo = (m) => html`<div class="capo"><h2>${GRUPPI[muscolo]}</h2><b class="medio">${quante(m)}</b></div><div class="traccia"><i style="width:${m.livello * 100}%"></i></div><p class="det">${m.esercizi.length ? m.esercizi.map(nomeEs).join(', ') : 'Nessun esercizio nella scheda'}</p>`;
function figura() {
  const m = muscoliSettimana(), livelli = Object.fromEntries(Object.entries(m).map(([k, x]) => [k, x.livello]));
  const tocca = (k) => { muscolo = k; aggiornaPalco({ muscolo }); const c = document.querySelector('.muscolo3d'); if (c) c.innerHTML = cartaMuscolo(m[k]); };
  const verso = (davanti) => { const b = document.querySelector('[data-az=corpoVolta]'); if (b) b.textContent = davanti ? 'Vedi dietro' : 'Vedi davanti'; };
  return html`${palco('corpo', { livelli, muscolo }, { muscolo: tocca, verso }, html`<button class="btn volta" data-az="corpoVolta">Vedi dietro</button>`)}
    <ul class="nascosto" aria-label="Serie degli ultimi 7 giorni per muscolo">${Object.entries(m).map(([k, x]) => html`<li>${GRUPPI[k]}: ${quante(x)}</li>`)}</ul><section class="scheda muscolo3d" aria-live="polite">${cartaMuscolo(m[muscolo])}</section>`;
}
azioni.corpoVolta = () => voltaPalco();

const giorniDiario = (dal, al) => [...new Set(S.diario.filter((v) => v.giorno >= dal && v.giorno <= al).map((v) => v.giorno))];
function riepilogo() {
  const g = giorno(), da = piuGiorni(g, -6), r = [], sed = S.sedute.filter((s) => s.giorno >= da && s.giorno <= g);
  if (sed.length) r.push(`${sed.length} ${sed.length === 1 ? 'seduta' : 'sedute'} e ${somma(sed, P.serieFatte)} serie.`);
  const pesi = (a, b) => S.misure.filter((m) => m.peso && m.giorno >= a && m.giorno <= b).map((m) => m.peso), p1 = pesi(piuGiorni(g, -13), piuGiorni(g, -7)), p2 = pesi(da, g);
  if (p2.length >= 2) { const m2 = media(p2), m1 = p1.length >= 2 ? media(p1) : null, dif = m1 && arrotonda(m2 - m1, 1); r.push(`Peso medio ${num(m2, 1, true)} kg${m1 ? (dif === 0 ? ', stabile rispetto ai 7 giorni prima' : `, ${num(Math.abs(dif))} kg ${dif < 0 ? 'in meno' : 'in più'} rispetto ai 7 giorni prima`) : ''}.`); }
  const gd = giorniDiario(da, g); if (gd.length >= 3) { const t = gd.map(totaliDi); r.push(`In media ${num(media(t.map((x) => x.kcal)), 0)} kcal e ${num(media(t.map((x) => x.p)), 0)} g di proteine su ${gd.length} giorni registrati.`); }
  const c = S.cardio.filter((x) => x.giorno >= da && x.giorno <= g); if (c.length) r.push(`${durata(somma(c, (x) => x.durata))} di cardio e corsa.`);
  return html`<section class="scheda blocco lime" style="gap:6px"><h2>Ultimi 7 giorni</h2>${r.length ? r.map((x) => html`<p>${x}</p>`) : html`<p class="det">Dati insufficienti per un riepilogo. Registra sedute, pesate o pasti per qualche giorno.</p>`}</section>`;
}

// ---------- Corpo ----------
const CIRC = [['braccio', 'Braccio'], ['avambraccio', 'Avambraccio'], ['torace', 'Torace']];
function corpo() {
  const pesi = S.misure.filter((m) => m.peso && m.giorno > piuGiorni(giorno(), -120)), mm = mediaMobile(S.misure).filter((x) => pesi.some((m) => m.giorno === x.giorno)), vita = S.misure.filter((m) => m.girovita), uv = ultimaMisura('girovita');
  const dovuta = !uv || giorniTra(uv.giorno, giorno()) >= 7, circ = CIRC.filter(([k]) => S.misure.some((m) => m[k])), uc = CIRC.map(([k]) => ultimaMisura(k)?.giorno).filter(Boolean).sort().at(-1);
  return html`<section class="scheda"><div class="capo"><h2>Peso</h2><button class="testo-btn" data-az="misure">${icona('piu')}Misure</button></div>
      ${pesi.length ? html`<div><span class="grande">${num(mm.at(-1).y, 1, true)} kg</span><small style="display:block">media dei 7 giorni fino al ${dataBreve(mm.at(-1).giorno)}</small></div>${graficoLinea('peso', { punti: pesi.map((m) => ({ giorno: m.giorno, y: m.peso })), linea: mm, unita: 'kg', titolo: 'Peso giornaliero e media mobile di 7 giorni', nomi: ['Pesata', 'Media 7 giorni'] })}` : html`<p class="det">Nessuna pesata. Tocca Misure per inserire il peso: qui vedrai la media di 7 giorni.</p>`}<small>Servono almeno 4 pesate a settimana.</small></section>
    <section class="scheda"><div class="capo"><h2>Girovita</h2>${uv ? html`<span class="medio">${num(uv.girovita)} cm</span>` : ''}</div>${vita.length > 1 ? graficoLinea('vita', { punti: vita.map((m) => ({ giorno: m.giorno, y: m.girovita })), unita: 'cm', titolo: 'Girovita' }) : ''}<small>${dovuta ? (uv ? `Ultima misura il ${dataBreve(uv.giorno)}. Basta una volta a settimana.` : 'Misuralo una volta a settimana, nello stesso punto.') : `Misurato il ${dataBreve(uv.giorno)}.`}</small></section>
    <section class="scheda"><h2>Circonferenze</h2>${circ.length ? html`<table><tr><th>Misura</th><th>Prima</th><th>Ultima</th></tr>${circ.map(([k, n]) => { const l = S.misure.filter((m) => m[k]).sort((a, b) => (a.giorno < b.giorno ? -1 : 1)); return html`<tr><td>${n}</td><td>${l.length > 1 ? `${num(l[0][k])} cm` : '–'}</td><td>${num(l.at(-1)[k])} cm</td></tr>`; })}</table>` : ''}<small>${uc ? `Prossima misura consigliata dal ${dataPiena(piuGiorni(uc, 28))}.` : 'Facoltative: braccio, avambraccio e torace, ogni 4 settimane.'}</small></section>`;
}
azioni.misure = () => foglioMisure(giorno());
function foglioMisure(g) {
  const m = misuraDi(g) || {};
  apriFoglio('Misure', () => html`<form data-invio="salvaMisure"><label class="campo"><span>Giorno</span><input type="date" name="giorno" value="${g}" max="${giorno()}" data-campo="misureGiorno"></label><div class="due">${campoTesto('peso', 'Peso', perCampo(m.peso), { unita: 'kg' })}${campoTesto('girovita', 'Girovita', perCampo(m.girovita), { unita: 'cm' })}</div><div class="tre">${CIRC.map(([k, n]) => campoTesto(k, n, perCampo(m[k]), { unita: 'cm' }))}</div><small>Compila solo ciò che hai misurato. Svuota un campo per eliminarlo.</small><p class="errore-testo" id="errore" role="alert"></p><button class="btn primario">Salva</button></form>`);
}
campi.misureGiorno = (c, d, t) => { if (t === 'change' && c.value) foglioMisure(c.value); };
azioni.salvaMisure = (f) => {
  const v = {}, g = f.giorno.value, e = (t) => { document.querySelector('#errore').innerHTML = html`${icona('avviso')}${t}`; };
  if (!g || g > giorno()) return e('Scegli un giorno fino a oggi.');
  for (const [k, a, b] of [['peso', 25, 350], ['girovita', 40, 250], ['braccio', 10, 80], ['avambraccio', 10, 60], ['torace', 40, 200]]) { v[k] = numeroTra(f[k].value, a, b); if (f[k].value.trim() && v[k] === null) return e(`Controlla ${k}: da ${a} a ${b}.`); }
  salvaMisura(g, v); chiudiFoglio(); disegna(); messaggio('Misure salvate');
};

// ---------- Cibo ----------
function cibo() {
  const g = giorno(), blocco = (n) => { const gg = giorniDiario(piuGiorni(g, 1 - n), g), t = gg.map(totaliDi); return html`<div><small>${n} giorni</small><span class="medio">${gg.length ? num(media(t.map((x) => x.kcal)), 0) : '–'} kcal</span><small>${gg.length ? num(media(t.map((x) => x.p)), 0) : '–'} g di proteine</small><small>${gg.length} ${gg.length === 1 ? 'giorno registrato' : 'giorni registrati'}</small></div>`; };
  const sett = settimane(8).map((l) => { const gg = giorniDiario(l, piuGiorni(l, 6)); return { et: dataBreve(l), lungo: `dal ${dataBreve(l)}, ${gg.length} giorni`, y: gg.length ? media(gg.map((x) => totaliDi(x).kcal)) : 0 }; }), a = valutaAdeguamento();
  return html`${S.diario.length ? html`<section class="scheda"><h2>Medie</h2><div class="valori">${blocco(7)}${blocco(28)}</div></section><section class="scheda"><h2>Calorie medie per settimana</h2>${graficoBarre('kcal', { voci: sett, unita: 'kcal', titolo: 'Calorie medie per settimana', colonna: 'kcal al giorno' })}</section>` : vuoto('cibo', 'Diario vuoto', 'Registra i pasti nella sezione Cibo: qui compaiono le medie.')}
    <section class="scheda"><h2>Andamento e calorie</h2><p>${a.testo}</p>${a.calo !== undefined ? html`<small>Variazione media del peso: ${num(-a.calo, 2)}% in una settimana.</small>` : ''}${a.tipo === 'proposta' ? html`<p><b>Proposta: ${a.delta > 0 ? '+' : ''}${num(a.delta, 0)} kcal al giorno.</b></p><button class="btn primario" data-az="accettaKcal" data-v="${a.delta}">Accetta la proposta</button><small>Se la ignori non cambia nulla.</small>` : ''}</section>`;
}
azioni.accettaKcal = async (b, d) => { const o = S.kv.obiettivi, v = Number(d.v); await salvaKv('obiettivi', { ...o, ...(o.kcalManuali ? { kcalManuali: o.kcalManuali + v } : { adeguamento: (o.adeguamento || 0) + v }), dal: giorno() }); disegna(); messaggio('Obiettivo aggiornato'); };

// ---------- Forza ----------
function forza() {
  const nomi = new Map(); for (const s of [...S.sedute].sort((a, b) => a.inizio - b.inizio)) for (const v of s.esercizi) if (!v.saltato && v.serie.some((x) => x.fatta)) nomi.set(v.id, nomeEs(v));
  if (!nomi.size) return vuoto('pesi', 'Nessuna serie registrata', 'Dopo il primo allenamento trovi qui la miglior serie e l\'andamento dei carichi.');
  if (!nomi.has(esercizio)) esercizio = nomi.keys().next().value;
  const st = P.storiaEsercizio(S.sedute, esercizio), m = P.migliorSerie(st), carico = st[0].carico;
  const punti = Object.values(Object.fromEntries([...st].reverse().map((v) => { const f = v.serie.filter((x) => x.fatta); return [v.giorno, { giorno: v.giorno, y: Math.max(...f.map((x) => (carico ? x.kg : x.rip) ?? 0)) }]; })));
  const l = piuGiorni(lunedi(giorno()), settimana * 7), sg = P.serieGruppoTra(S.sedute, l, piuGiorni(l, 6)), max = Math.max(12, ...Object.values(sg));
  return html`<section class="scheda"><label class="campo"><span>Esercizio</span><select data-campo="esercizio">${[...nomi].sort((a, b) => a[1].localeCompare(b[1], 'it')).map(([id, n]) => html`<option value="${id}" ${id === esercizio ? html`selected` : ''}>${n}</option>`)}</select></label>
      ${m ? html`<div><small>Miglior serie, ${dataPiena(m.giorno)}</small><span class="grande" style="display:block">${carico ? `${num(m.kg, 3)} kg × ${m.rip}` : `${m.rip} ripetizioni`}</span></div>` : ''}
      ${graficoLinea('es', { punti, unita: carico ? 'kg' : 'rip', titolo: `Andamento di ${nomi.get(esercizio)}`, nomi: [carico ? 'Carico massimo (kg)' : 'Ripetizioni massime'] })}</section>
    <section class="scheda"><div class="capo"><h2>Serie per gruppo</h2></div><div class="capo" style="margin:-6px -8px"><button class="tondo" style="flex:none" data-az="settimana" data-v="-1" aria-label="Settimana precedente">${icona('sinistra')}</button><small style="text-align:center;flex:1">${dataBreve(l)} – ${dataBreve(piuGiorni(l, 6))}</small><button class="tondo" data-az="settimana" data-v="1" aria-label="Settimana successiva" ${settimana < 0 ? '' : html`disabled style="opacity:.3"`}>${icona('destra')}</button></div>
      <div class="barre">${Object.entries(GRUPPI).map(([k, n]) => html`<span>${n}</span><div class="traccia"><i style="width:${((sg[k] || 0) / max) * 100}%"></i></div><b>${sg[k] || 0}</b>`)}</div><small>Totale: ${somma(Object.values(sg))} serie</small></section>`;
}
campi.esercizio = (c, d, t) => { if (t === 'change') { esercizio = c.value; disegna(); } };
azioni.settimana = (b, d) => { settimana = Math.min(0, settimana + Number(d.v)); disegna(); };

// ---------- Cardio ----------
function cardio() {
  if (!S.cardio.length) return vuoto('corsa', 'Nessuna attività', 'Registra o importa una corsa da Allenamento, Cardio e corsa.');
  const sett = settimane(8).map((l) => { const c = S.cardio.filter((x) => x.giorno >= l && x.giorno <= piuGiorni(l, 6)); return { et: dataBreve(l), lungo: `dal ${dataBreve(l)}`, y: Math.round(somma(c, (x) => x.durata) / 60), km: somma(c, (x) => x.distanza) / 1000 }; });
  const corse = S.cardio.filter((c) => c.tipo === 'corsa').sort((a, b) => b.inizio - a.inizio), conKm = corse.filter((c) => c.distanza);
  const perG = (f) => Object.values(Object.fromEntries([...corse].reverse().filter(f).map((c) => [c.giorno, { giorno: c.giorno, y: f(c) }])));
  const fc = perG((c) => c.fcMedia), pa = perG((c) => (c.distanza ? c.durata / 60 / (c.distanza / 1000) : 0));
  return html`<section class="scheda"><h2>Minuti a settimana</h2>${graficoBarre('min', { voci: sett, unita: 'min', titolo: 'Minuti di cardio e corsa per settimana', colonna: 'Minuti' })}<small>Distanza di questa settimana: ${num(sett.at(-1).km, 2)} km</small></section>
    ${conKm.length ? html`<section class="scheda"><h2>Corse</h2><table><tr><th>Giorno</th><th>km</th><th>Passo</th><th>Battito</th></tr>${conKm.slice(0, 10).map((c) => html`<tr><td>${dataBreve(c.giorno)}</td><td>${num(c.distanza / 1000, 2)}</td><td>${passo(c.durata, c.distanza)}</td><td>${c.fcMedia || '–'}</td></tr>`)}</table></section>` : ''}
    ${pa.length > 1 ? html`<section class="scheda"><h2>Passo medio</h2>${graficoLinea('passo', { punti: pa, unita: 'min/km', titolo: 'Passo medio delle corse, in minuti per chilometro', dec: 1 })}<small>Minuti per chilometro: più basso significa più veloce.</small></section>` : ''}
    ${fc.length > 1 ? html`<section class="scheda"><h2>Battito medio in corsa</h2>${graficoLinea('fc', { punti: fc, unita: 'bpm', titolo: 'Battito medio delle corse', dec: 0 })}</section>` : ''}`;
}
