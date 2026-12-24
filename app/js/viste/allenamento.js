// Allenamento: scelta della seduta, seduta in corso, storico, editor della scheda, archivio.
import { S, salva, salvaKv, elimina, concludiSeduta, foto } from '../stato.js';
import { html, num, perCampo, numeroTra, giorno, dataRelativa, dataLunga, dataBreve, durata, perDataOra, nuovoId, copia, piuGiorni, giorniTra, leggiDurata, perDurata } from '../util.js';
import { GRUPPI, PROGRAMMA_3, volumeTesto, seriePerSeduta, prossimaSeduta, sostituzioni, nomeEs, nomeAllenamento } from '../scheda.js';
import * as P from '../progressione.js';
import { CARDIO_SEDUTA, testoCardio, AVVISO_MEDICO } from '../cardio.js';
import { azioni, campi, viste, vai, disegna, aggiorna, apriFoglio, chiudiFoglio, ridisegnaFoglio, conferma, messaggio, vuoto, riga, segmenti, campoTesto, rotta } from '../ui.js';
import { icona } from '../icone.js';
import { disegno } from '../disegni.js';
import { in3d, palco, aggiornaPalco } from '../3d/palco.js';
import { miniatura, apriEsercizio } from './esercizio.js';
import { rimbalzo, scoppio } from '../effetti.js';

export const pillola = (tipo, piccola) => html`<span class="pillola ${/^[ABC]$/.test(tipo) ? 'p-' + tipo : 'p-X'} ${piccola ? 'piccola' : ''}" aria-hidden="true">${tipo}</span>`;
const daScheda = (id) => S.kv.scheda.flatMap((s) => s.esercizi).find((e) => e.id === id);

// ---------- Suggerimenti ----------
/** Suggerimento ancora da decidere per un esercizio, con la seduta che lo ha generato. */
export function suggerimentoAperto(id) {
  const st = P.storiaEsercizio(S.sedute, id), es = daScheda(id) || st[0];
  if (!st[0]) return null;
  const sug = P.suggerimento({ scatto: 2.5, ...es }, st);
  if (!sug || S.kv.prossimi[id]?.sedutaId === st[0].sedutaId) return null;
  return { ...sug, id, nome: nomeEs(es), sedutaId: st[0].sedutaId };
}
const testoSug = (s, q) => ({
  aumenta: () => `${q} prova ${num(s.kg, 3)} kg (ora ${num(s.da, 3)}), ripartendo da ${s.rip} ripetizioni.`,
  piu: () => (s.sec ? `${q} prova ${s.sec} secondi di tenuta.` : `${q} prova ${s.rip} ripetizioni per serie.`),
  recupero: () => `${P.MSG_RECUPERO}.`, dolore: () => P.MSG_DOLORE,
})[s.tipo]();
export function schedaSug(s, conNome = true) {
  const scelta = s.tipo === 'aumenta' || s.tipo === 'piu';
  return html`<div class="avviso ${s.tipo === 'dolore' ? 'stop' : ''}">${icona(scelta ? 'grafico' : 'avviso')}<div>${conNome ? html`<b>${s.nome}</b><br>` : ''}${testoSug(s, conNome ? 'Prossima volta' : 'Oggi')}${scelta ? html`<div class="due"><button class="testo-btn" data-az="sugSi" data-id="${s.id}">Accetta</button><button class="testo-btn" data-az="sugNo" data-id="${s.id}">Ignora</button></div>` : ''}</div></div>`;
}
function decidi(id, accettato) {
  const s = suggerimentoAperto(id);
  if (!s) return;
  S.kv.prossimi[id] = { sedutaId: s.sedutaId, accettato, kg: s.kg ?? null, rip: s.rip ?? null, sec: s.sec ?? null };
  salvaKv('prossimi');
  // Se l'esercizio è già nella seduta in corso, aggiorna le serie non ancora svolte.
  const v = accettato && S.kv.bozza?.esercizi.find((x) => x.id === id);
  if (v) { for (const x of v.serie) if (!x.fatta && s.kg) x.kg = s.kg; v.obiettivo = { rip: s.rip ?? null, sec: s.sec ?? null }; salvaKv('bozza'); }
  aggiorna(); messaggio(accettato ? 'Suggerimento accettato' : 'Suggerimento ignorato');
}
azioni.sugSi = (b, d) => decidi(d.id, true);
azioni.sugNo = (b, d) => decidi(d.id, false);

// ---------- Creazione ----------
function voceDa(e, leggera) {
  const u = P.storiaEsercizio(S.sedute, e.id)[0], dec = S.kv.prossimi[e.id];
  const ok = dec?.accettato && dec.sedutaId === u?.sedutaId ? dec : null;
  const n = leggera ? P.serieLeggere(e.serie) : e.serie, svolte = u?.serie.filter((x) => x.fatta) || [];
  return {
    uid: nuovoId(), id: e.id, nome: e.nome, gruppo: e.gruppo, carico: e.carico, min: e.min, max: e.max, previste: n, scatto: e.scatto, notaTecnica: e.nota || '',
    perGamba: !!e.perGamba, secondi: e.secondi || null, superserie: e.superserie || null, alternativa: e.alternativa || null,
    obiettivo: ok ? { rip: ok.rip, sec: ok.sec } : null, riserva: null, nota: '', saltato: false, dolore: false,
    serie: Array.from({ length: n }, (_, i) => ({ kg: e.carico ? ok?.kg ?? (svolte[i] || svolte.at(-1))?.kg ?? null : null, rip: null, sec: null, fatta: false })),
  };
}
export async function iniziaSeduta(tipo) {
  if (S.kv.bozza) return vai('seduta');
  const s = S.kv.scheda.find((x) => x.id === tipo), leggera = P.leggeraAttiva(S.kv.leggera), ora = Date.now();
  if (!s?.esercizi.length) return messaggio('Questa seduta non ha esercizi. Aggiungili dalla scheda.');
  salvaKv('bozza', { id: nuovoId(), tipo, nome: s.nome, giorno: giorno(), inizio: ora, fine: null, leggera, note: '', riscaldamento: false, cardio: null, esercizi: s.esercizi.map((e) => voceDa(e, leggera)) });
  aperti = new Set([S.kv.bozza.esercizi[0].uid]); passi = []; scelta.tipo = scelta.guardato = null;
  vai('seduta');
}
azioni.inizia = (b, d) => { chiudiFoglio(); iniziaSeduta(d.tipo); };

// ---------- Scelta in 3D: attrezzi a rotazione e schede da sfogliare ----------
/** tipo: allenamento scelto in Oggi. guardato: quello che si sta guardando in Allenamento, che non cambia la scelta di Oggi. Valgono finché si inizia una seduta o si chiude l'app. */
export const scelta = { tipo: null, guardato: null };
export const frecce = (az) => html`<button class="tondo prec" data-az="${az}" data-v="-1" aria-label="Allenamento precedente">${icona('sinistra')}</button><button class="tondo succ" data-az="${az}" data-v="1" aria-label="Allenamento successivo">${icona('destra')}</button>`;
/** Allenamento prima (-1) o dopo (1) quello mostrato. */
export const vicino = (v) => { const l = ['A', 'B', 'C']; return l[(l.indexOf(document.body.dataset.tipo) + Number(v) + 3) % 3]; };
const parti = (tipo) => html`<button class="btn primario" data-az="inizia" data-tipo="${tipo}" ${S.kv.bozza ? '' : html`aria-label="Inizia allenamento ${tipo}"`}>${S.kv.bozza ? `Riprendi ${S.kv.bozza.tipo}` : 'Inizia'}</button>`;
/** Cambia l'attrezzo senza ridisegnare la pagina, così la rotazione non si interrompe e il fuoco resta sulla freccia. */
function scegli(tipo) {
  scelta.guardato = document.body.dataset.tipo = tipo; aggiornaPalco({ tipo });
  const c = document.querySelector('.scelta3d .carta'); if (c) c.innerHTML = cartaScelta(tipo);
}
const cartaScelta = (t) => html`<div class="capo"><span class="pillola" aria-hidden="true">${t}</span><h2 aria-live="polite">${nomeAllenamento(t)}</h2></div><div class="due"><button class="btn" data-az="vai" data-a="allenamento/${t}" aria-label="Vedi gli esercizi dell'allenamento ${t}">Vedi esercizi</button>${parti(t)}</div>`;
azioni.ruota = (b, d) => scegli(vicino(d.v));
const sceltaIn3d = (t) => html`<section class="scelta3d">${palco('allenamento', { tipo: t }, { scegli, apri: () => vai('allenamento/' + document.body.dataset.tipo) }, frecce('ruota'))}<div class="carta blocco tono">${cartaScelta(t)}</div></section>`;
function sfoglia(t) {
  const s = S.kv.scheda.find((x) => x.id === t); scelta.guardato = t;
  return { titolo: nomeAllenamento(t), tipo: t, indietro: 'allenamento', corpo: html`${palco('allenamento', { tipo: t, sfoglia: true })}
    ${s.esercizi.length ? html`<div class="nastro" role="list" aria-label="Esercizi dell'allenamento ${t}">${s.esercizi.map((e) => { const mia = foto.get(e.id), d = disegno(e.id), n = nomeEs(e); return html`<article role="listitem"><button data-az="immagine" data-tipo="${t}" data-id="${e.id}" data-scheda="1" aria-label="Mostra come si esegue: ${n}">${mia ? html`<img class="mia" src="${mia.url}" alt="Foto tua: ${n}">` : d ? html`<img src="${d.file}" alt="${d.alt}" width="900" height="600">` : icona('pesi')}</button><div><h3>${n}</h3><p>${volumeTesto(e)}</p></div></article>`; })}</div>` : vuoto('pesi', 'Nessun esercizio', 'Aggiungili da Modifica la scheda.')}
    ${parti(t)}` };
}

// ---------- Vista principale ----------
export const avvisoLeggera = () => {
  if (P.leggeraAttiva(S.kv.leggera)) return html`<div class="avviso">${icona('info')}<div>Settimana leggera fino al ${dataBreve(S.kv.leggera.al)}: circa il 40% di serie in meno.<br><button class="testo-btn" data-az="leggeraStop">Torna alla scheda normale</button></div></div>`;
  if (P.proponiLeggera(S.kv.cicloInizio, S.kv.leggera)) return html`<div class="avviso">${icona('info')}<div><b>Settimana leggera</b><br>Sono passate 8 settimane. Puoi fare 7 giorni con circa il 40% di serie in meno.<div class="due"><button class="testo-btn" data-az="leggeraSi">Attiva</button><button class="testo-btn" data-az="leggeraNo">Salta</button></div></div></div>`;
  return '';
};
azioni.leggeraSi = () => { const g = giorno(); salvaKv('leggera', { dal: g, al: piuGiorni(g, 6) }); salvaKv('cicloInizio', piuGiorni(g, 7)); disegna(); };
azioni.leggeraNo = () => { salvaKv('cicloInizio', giorno()); disegna(); messaggio('Settimana leggera saltata'); };
azioni.leggeraStop = () => { salvaKv('leggera', null); salvaKv('cicloInizio', giorno()); disegna(); };

export function consigli(prossima) {
  const ultimaC = S.sedute.filter((s) => s.fine && s.tipo === 'C').sort((a, b) => b.inizio - a.inizio)[0];
  if (prossima === 'A' && ultimaC && giorniTra(ultimaC.giorno, giorno()) < 2) return 'Tra C e A lascia almeno un giorno di pausa: i tricipiti lavorano in entrambe.';
  return '';
}
const ultimaVolta = (tipo) => { const u = S.sedute.filter((s) => s.fine && s.tipo === tipo).sort((a, b) => b.inizio - a.inizio)[0]; return u ? `ultima: ${dataRelativa(u.giorno).toLowerCase()}` : 'mai svolta'; };
viste.allenamento = (quale) => {
  const p = prossimaSeduta(S.sedute, S.kv.scheda), b = S.kv.bozza, tre = in3d('attrezzi') && ['A', 'B', 'C'].every((k) => S.kv.scheda.some((s) => s.id === k));
  if (quale && tre && /^[ABC]$/.test(quale)) return sfoglia(quale);
  if (quale) { vai('allenamento', true); return null; }
  const t = scelta.guardato || b?.tipo || scelta.tipo || p;
  return { titolo: 'Allenamento', tipo: tre ? t : b?.tipo || p, corpo: html`
    ${b ? html`<section class="scheda blocco tono"><div class="capo"><div><h2>${nomeAllenamento(b.tipo)} in corso</h2><small>${P.serieFatte(b)} serie fatte</small></div>${pillola(b.tipo)}</div><button class="btn primario" data-az="vai" data-a="seduta">Riprendi</button></section>` : ''}
    ${avvisoLeggera()}
    ${tre ? sceltaIn3d(t) : html`<section class="scheda lista sedute">${S.kv.scheda.map((s) => html`<button class="riga ${s.id === p && !b ? 'prossima' : ''}" data-az="anteprima" data-tipo="${s.id}">${pillola(s.id)}<span class="cresci"><b>${nomeAllenamento(s.id)}</b><small>${s.id === p ? 'Prossima · ' : ''}${s.esercizi.length} esercizi, ${seriePerSeduta(s)} serie · ${ultimaVolta(s.id)}</small></span>${icona('destra')}</button>`)}</section>`}
    <section class="scheda lista">
      ${riga('vai', { a: 'cardio' }, 'Cardio e corsa', 'Registra, importa, guida', 'destra', icona('corsa'))}
      ${riga('vai', { a: 'storico' }, 'Storico', S.sedute.length ? `${S.sedute.length} ${S.sedute.length === 1 ? 'seduta' : 'sedute'}` : 'Ancora nessuna seduta', 'destra', icona('storico'))}
      ${riga('vai', { a: 'scheda' }, 'Modifica la scheda', 'Esercizi, serie, ripetizioni, ordine', 'destra', icona('modifica'))}
      ${riga('vai', { a: 'archivio' }, 'Programma 3', 'Scheda precedente, sola lettura', 'destra', icona('lista'))}
    </section>` };
};
azioni.anteprima = (b, d) => {
  const s = S.kv.scheda.find((x) => x.id === d.tipo);
  apriFoglio(nomeAllenamento(s.id), () => html`<div class="lista scheda">${s.esercizi.map((e) => html`<div class="riga">${miniatura(e.id, nomeEs(e), { tipo: s.id, id: e.id })}<span class="cresci"><b>${nomeEs(e)}</b><small>${volumeTesto(e)}</small></span></div>`)}</div>
    <button class="btn primario" data-az="inizia" data-tipo="${s.id}">${S.kv.bozza ? 'Vai alla seduta in corso' : 'Inizia'}</button>`);
};

/** Dalla seduta (uid) o dall'anteprima (tipo, id): in questo caso si può tornare all'elenco, nello stesso punto. */
azioni.immagine = (b, d) => {
  if (d.uid) { const v = voceDi(corrente(), d.uid); return apriEsercizio({ id: v.id, nome: nomeEs(v), volume: volumeTesto({ ...v, serie: v.previste }), nota: v.notaTecnica }); }
  const e = S.kv.scheda.find((x) => x.id === d.tipo).esercizi.find((x) => x.id === d.id), voce = { id: e.id, nome: nomeEs(e), volume: volumeTesto(e), nota: e.nota };
  if (d.scheda) return apriEsercizio(voce);
  const corpo = () => document.querySelector('.foglio-corpo'), y = corpo().scrollTop;
  apriEsercizio(voce, () => { azioni.anteprima(null, { tipo: d.tipo }); corpo().scrollTop = y; });
};

// ---------- Seduta (in corso o dallo storico) ----------
let aperti = new Set(), passi = [], chiaveCampo = null, attuale = null;
/** Seduta mostrata a schermo: quella in corso oppure una dello storico. */
function corrente() {
  const { vista, par } = rotta();
  return vista === 'seduta' ? S.kv.bozza : S.sedute.find((s) => s.id === par[0]);
}
const salvaCorrente = (s) => (s.fine ? salva('sedute', s) : salvaKv('bozza'));
function ricorda(s, chiave = null) {
  if (chiave && chiave === chiaveCampo) return;
  chiaveCampo = chiave; passi.push(JSON.stringify(s)); if (passi.length > 40) passi.shift();
  const b = document.querySelector('[data-az=annullaPasso]'); if (b) b.disabled = false;
}
function modifica(f) { const s = corrente(); ricorda(s); f(s); salvaCorrente(s); aggiorna(); }
azioni.annullaPasso = () => {
  if (!passi.length) return;
  const s = JSON.parse(passi.pop()); chiaveCampo = null;
  if (s.fine) salva('sedute', s); else salvaKv('bozza', s);
  aggiorna();
};
const voceDi = (s, uid) => s.esercizi.find((v) => v.uid === uid);
const completa = (v) => v.saltato || (v.serie.length > 0 && v.serie.every((x) => x.fatta));

const serieTesto = (v) => {
  const f = v.serie.filter((x) => x.fatta);
  if (!f.length) return 'nessuna serie';
  const uguali = f.every((x) => x.kg === f[0].kg), sec = f.some((x) => x.sec) ? ` + ${f.map((x) => x.sec ?? '–').join(', ')}"` : '';
  if (!v.carico) return `${f.map((x) => x.rip ?? '–').join(', ')} rip${sec}`;
  return uguali ? `${num(f[0].kg, 3)} kg × ${f.map((x) => x.rip ?? '–').join(', ')}` : f.map((x) => `${num(x.kg, 3)}×${x.rip ?? '–'}`).join(', ');
};
const riservaTesto = (r) => (r === null || r === undefined ? '' : ` · riserva ${r === 3 ? '3+' : r}`);

function bloccoEsercizio(v, s, inSuper = false) {
  const nome = nomeEs(v);
  const prec = P.storiaEsercizio(S.sedute, v.id).filter((x) => x.sedutaId !== s.id && (!s.fine || x.giorno <= s.giorno))[0];
  const aperto = aperti.has(v.uid), fatte = v.serie.filter((x) => x.fatta).length, ok = completa(v);
  const sug = !s.fine && aperto && !v.saltato && suggerimentoAperto(v.id), svolte = prec?.serie.filter((x) => x.fatta) || [];
  const classe = v.secondi ? 'sec' : v.carico ? '' : 'solo';
  return html`<${inSuper ? 'div' : 'section'} class="${inSuper ? 'superserie' : 'scheda es'} ${aperto ? 'aperto' : ''}" id="es-${v.uid}">
    <div class="es-capo" ${inSuper ? html`style="margin-top:0"` : ''}>${miniatura(v.id, nome, { uid: v.uid })}<button data-az="apri" data-uid="${v.uid}" aria-expanded="${String(aperto)}"><h3>${nome}</h3><span class="riepilogo"><span class="stato ${ok && !v.saltato ? 'ok' : ''}">${ok && !v.saltato ? icona('spunta') : v.saltato ? '–' : fatte || ''}</span><small>${v.saltato ? 'Saltato oggi' : `${volumeTesto({ ...v, serie: v.previste })}${aperto ? '' : ` · ${fatte}/${v.serie.length}`}`}</small></span></button>
    <button class="tondo" data-az="menuEs" data-uid="${v.uid}" aria-label="Opzioni per ${nome}">${icona('menu')}</button></div>
    ${!aperto ? '' : v.saltato ? html`<button class="btn" data-az="saltaEs" data-uid="${v.uid}">Riprendi l'esercizio</button>` : html`
      ${v.sostituisce ? html`<small>Al posto di ${nomeEs({ id: v.idOriginale, nome: v.sostituisce })}, solo per oggi</small>` : ''}
      <small>${prec ? html`Volta scorsa (${dataBreve(prec.giorno)}): <b style="color:var(--testo)">${serieTesto(prec)}</b>${riservaTesto(prec.riserva)}` : 'Prima volta: inserisci tu i valori.'}</small>
      ${prec?.nota ? html`<small>Nota della volta scorsa: ${prec.nota}</small>` : ''}
      ${sug ? schedaSug(sug, false) : ''}${v.dolore ? html`<div class="avviso stop">${icona('avviso')}<div>${P.MSG_DOLORE}</div></div>` : ''}
      ${v.notaTecnica ? html`<details><summary>${icona('giu')}Nota tecnica</summary><p class="det">${v.notaTecnica}</p></details>` : ''}
      <div class="serie testa ${classe}" aria-hidden="true"><small></small>${v.carico ? html`<small>kg</small>` : ''}<small>${v.perGamba ? 'rip. per gamba' : 'ripetizioni'}</small>${v.secondi ? html`<small>secondi</small>` : ''}<small>fatta</small></div>
      ${v.serie.map((x, i) => { const p = svolte[i] || svolte.at(-1), n = `serie ${i + 1} di ${nome}`, d = html`data-uid="${v.uid}" data-i="${i}"`; return html`<div class="serie ${classe}"><b>${i + 1}</b>
        ${v.carico ? html`<input inputmode="decimal" enterkeyhint="next" autocomplete="off" data-campo="serie" data-k="kg" ${d} value="${perCampo(x.kg)}" placeholder="–" aria-label="Chili, ${n}">` : ''}
        <input inputmode="numeric" enterkeyhint="done" autocomplete="off" data-campo="serie" data-k="rip" ${d} value="${perCampo(x.rip)}" placeholder="${v.obiettivo?.rip ?? p?.rip ?? v.min}" aria-label="Ripetizioni, ${n}">
        ${v.secondi ? html`<input inputmode="numeric" enterkeyhint="done" autocomplete="off" data-campo="serie" data-k="sec" ${d} value="${perCampo(x.sec)}" placeholder="${v.obiettivo?.sec ?? p?.sec ?? '–'}" aria-label="Secondi, ${n}">` : ''}
        <button class="spunta" role="checkbox" aria-checked="${String(x.fatta)}" data-az="spunta" ${d} aria-label="Fatta, ${n}">${icona('spunta')}</button></div>`; })}
      <div class="due"><button class="btn" data-az="menoSerie" data-uid="${v.uid}" ${v.serie.length < 2 ? html`disabled` : ''}>${icona('meno')}Serie</button><button class="btn" data-az="piuSerie" data-uid="${v.uid}">${icona('piu')}Serie</button></div>
      ${ok ? html`<div class="riserva"><p style="margin-bottom:8px;font-weight:600">Quante ripetizioni avevi ancora?</p>${segmenti('riserva', [[0, '0'], [1, '1'], [2, '2'], [3, '3+']], v.riserva ?? '', 'Ripetizioni ancora possibili', { uid: v.uid })}</div>` : ''}
      ${v.nota || v.notaAperta ? html`<label class="campo"><span>Nota</span><textarea data-campo="notaEs" data-uid="${v.uid}" rows="2">${v.nota}</textarea></label>` : ''}`}
  </${inSuper ? 'div' : 'section'}>`;
}
/** Raggruppa gli esercizi consecutivi della stessa superserie. */
function gruppi(esercizi) {
  const g = [];
  for (const v of esercizi) { const u = g.at(-1); if (v.superserie && u?.[0].superserie === v.superserie) u.push(v); else g.push([v]); }
  return g;
}
function corpoSeduta(s) {
  return gruppi(s.esercizi).map((g) => (g.length === 1 ? bloccoEsercizio(g[0], s) : html`<section class="scheda es ${g.some((v) => aperti.has(v.uid)) ? 'aperto' : ''}"><div class="titolo-super"><h3>Superserie, ${g[0].previste} giri</h3><small>Una serie di ciascun esercizio, senza pausa tra i due.</small></div>${g.map((v) => bloccoEsercizio(v, s, true))}</section>`));
}
const bottoneAnnulla = () => html`<button class="tondo" data-az="annullaPasso" aria-label="Annulla ultima modifica" ${passi.length ? '' : html`disabled style="opacity:.4"`}>${icona('annulla')}</button>`;
function cambia(id) { if (attuale !== id) { attuale = id; passi = []; chiaveCampo = null; } }

viste.seduta = () => {
  const s = S.kv.bozza;
  if (!s) { vai('allenamento', true); return null; }
  cambia(s.id);
  if (!s.esercizi.some((v) => aperti.has(v.uid))) { const v = s.esercizi.find((x) => !completa(x)); if (v) apriVoce(s, v.uid); }
  const tot = s.esercizi.filter((v) => !v.saltato).reduce((t, v) => t + v.serie.length, 0), f = P.serieFatte(s), c = CARDIO_SEDUTA[s.tipo];
  const tre = in3d('attrezzi'), av = P.avanzamento(s), leggera = s.leggera ? ' · settimana leggera' : '';
  return { titolo: nomeAllenamento(s.tipo), stretto: true, tipo: s.tipo, indietro: 'allenamento', senzaBarra: true, destra: html`${bottoneAnnulla()}<button class="tondo" data-az="menuSeduta" aria-label="Opzioni della seduta">${icona('menu')}</button>`, corpo: html`
    ${tre ? palco('seduta', { id: s.id, tipo: s.tipo, ...av }) : ''}
    <div class="avanza"><div class="capo" style="margin-bottom:8px">${tre ? html`<span class="medio">${av.fatti} di ${av.totale}<span class="nascosto"> esercizi completati</span></span><small>${f} di ${tot} serie${leggera}</small>` : html`<small>${nomeAllenamento(s.tipo)}${leggera}</small><small>${f} di ${tot} serie</small>`}</div><div class="traccia" role="progressbar" aria-label="Serie fatte" aria-valuemin="0" aria-valuenow="${f}" aria-valuemax="${tot}"><i style="width:${tot ? (f / tot) * 100 : 0}%"></i></div></div>
    <label class="scheda minore opzione" style="flex-direction:row;padding-block:8px"><input type="checkbox" data-campo="riscaldamento" ${s.riscaldamento ? html`checked` : ''}><span class="cresci"><b>Riscaldamento</b><small>5 minuti facili prima dei pesi</small></span></label>
    ${corpoSeduta(s)}
    ${c ? html`<section class="scheda"><div class="capo"><div><h3>${c.titolo}</h3><small>Dopo i pesi, massimo 15 minuti</small></div>${s.cardio ? html`<span class="stato ok">${icona('spunta')}</span>` : ''}</div><p class="det">${testoCardio(s.tipo, S.kv.cardioStato)}</p>${s.cardio ? html`<small>${durata(s.cardio.durata)}${s.cardio.sforzo ? ` · sforzo ${s.cardio.sforzo} su 10` : ''}${s.cardio.kmh ? ` · ${num(s.cardio.kmh)} km/h` : ''}</small>` : ''}<button class="btn" data-az="cardioSeduta">${s.cardio ? 'Modifica cardio' : 'Registra cardio'}</button></section>` : ''}
    <label class="campo"><span>Nota della seduta</span><textarea data-campo="notaSeduta" rows="2">${s.note}</textarea></label>
    <button class="btn primario" data-az="concludi">Termina allenamento</button>` };
};

/** Apre un esercizio; in una superserie apre anche il compagno, perché si alternano. */
const apriVoce = (s, uid) => { for (const v of gruppi(s.esercizi).find((g) => g.some((x) => x.uid === uid)) || []) if (v.uid === uid || !completa(v)) aperti.add(v.uid); };
azioni.apri = (b, d) => { if (aperti.has(d.uid)) aperti.delete(d.uid); else apriVoce(corrente(), d.uid); disegna(); };
campi.serie = (c, d, tipo) => {
  const s = corrente(), v = voceDi(s, d.uid), x = v?.serie[d.i], n = numeroTra(c.value, 0, d.k === 'kg' ? 1000 : 3600);
  if (!x) return;
  if (tipo === 'change') {
    c.value = perCampo(x[d.k]); c.setAttribute('aria-invalid', 'false');
    // Il primo carico inserito si riporta sulle serie successive ancora vuote.
    if (d.k === 'kg' && x.kg !== null) { let cambiato = false; v.serie.forEach((y, i) => { if (i > d.i && y.kg === null && !y.fatta) { y.kg = x.kg; cambiato = true; const e = document.querySelector(`[data-campo=serie][data-k=kg][data-uid="${d.uid}"][data-i="${i}"]`); if (e) e.value = perCampo(x.kg); } }); if (cambiato) salvaCorrente(s); }
    return;
  }
  if (n === null && c.value.trim()) return;
  ricorda(s, `${d.uid}-${d.i}-${d.k}`);
  x[d.k] = n === null ? null : d.k === 'kg' ? n : Math.round(n);
  salvaCorrente(s);
};
azioni.spunta = (b, d) => {
  const s = corrente(), v = voceDi(s, d.uid), x = v.serie[d.i];
  if (!x.fatta && v.carico && x.kg === null) { document.querySelector(`[data-campo=serie][data-k=kg][data-uid="${d.uid}"][data-i="${d.i}"]`)?.focus(); return messaggio('Inserisci i kg (0 se usi solo il corpo)'); }
  modifica(() => {
    x.fatta = !x.fatta;
    if (!x.fatta) return;
    const segna = (k) => { const e = document.querySelector(`[data-campo=serie][data-k=${k}][data-uid="${d.uid}"][data-i="${d.i}"]`); return e ? numeroTra(e.placeholder, 0, 3600) : null; };
    x.rip ??= segna('rip'); if (v.secondi) x.sec ??= segna('sec');
  });
  const nuovo = document.querySelector(`.spunta[data-uid="${CSS.escape(d.uid)}"][data-i="${d.i}"]`);
  if (x.fatta && completa(v)) document.querySelector(`#es-${CSS.escape(d.uid)} .riserva`)?.scrollIntoView({ block: 'nearest' });
  if (x.fatta) { if (completa(v)) scoppio(nuovo); rimbalzo(nuovo); } // dopo lo scorrimento, per partire dal pulsante
};
azioni.riserva = (b, d) => {
  modifica((s) => {
    const v = voceDi(s, d.uid); v.riserva = Number(d.v);
    if (s.fine) return;
    const poi = s.esercizi.find((x) => !completa(x));
    if (poi) { aperti.delete(d.uid); apriVoce(s, poi.uid); }
  });
  const s = corrente(), poi = !s.fine && s.esercizi.find((x) => !completa(x));
  if (poi) document.querySelector(`#es-${CSS.escape(poi.uid)}`)?.scrollIntoView({ block: 'center' });
};
azioni.piuSerie = (b, d) => modifica((s) => { const v = voceDi(s, d.uid); v.serie.push({ kg: v.carico ? v.serie.at(-1)?.kg ?? null : null, rip: null, sec: null, fatta: false }); });
azioni.menoSerie = (b, d) => modifica((s) => { voceDi(s, d.uid).serie.pop(); });
campi.notaEs = (c, d, t) => { if (t !== 'input') return; const s = corrente(); ricorda(s, 'nota' + d.uid); voceDi(s, d.uid).nota = c.value; salvaCorrente(s); };
campi.notaSeduta = (c, d, t) => { if (t !== 'input') return; const s = corrente(); ricorda(s, 'nota'); s.note = c.value; salvaCorrente(s); };
campi.riscaldamento = (c, d, t) => { if (t !== 'change') return; const s = corrente(); ricorda(s); s.riscaldamento = c.checked; salvaCorrente(s); };

azioni.menuEs = (b, d) => {
  const v = voceDi(corrente(), d.uid);
  apriFoglio(nomeEs(v), () => html`<div class="scheda lista">
    ${riga('saltaEs', { uid: d.uid }, v.saltato ? "Riprendi l'esercizio" : 'Salta solo per oggi', '', 'destra', icona('annulla'))}
    ${riga('sostituisci', { uid: d.uid }, 'Sostituisci solo per oggi', '', 'destra', icona('scambia'))}
    ${riga('notaAggiungi', { uid: d.uid }, 'Aggiungi una nota', '', 'destra', icona('modifica'))}
    ${riga('dolore', { uid: d.uid }, v.dolore ? 'Togli la segnalazione di dolore' : 'Segnala dolore', '', 'destra', icona('avviso'))}</div>`);
};
azioni.saltaEs = (b, d) => { chiudiFoglio(); modifica((s) => { const v = voceDi(s, d.uid); v.saltato = !v.saltato; if (!v.saltato) aperti.add(v.uid); else { aperti.delete(v.uid); const p = !s.fine && s.esercizi.find((x) => !completa(x)); if (p) aperti.add(p.uid); } }); };
azioni.notaAggiungi = (b, d) => { chiudiFoglio(); const v = voceDi(corrente(), d.uid); v.notaAperta = true; aperti.add(d.uid); disegna(); delete v.notaAperta; document.querySelector(`[data-campo=notaEs][data-uid="${d.uid}"]`)?.focus(); };
azioni.dolore = (b, d) => { chiudiFoglio(); aperti.add(d.uid); modifica((s) => { const v = voceDi(s, d.uid); v.dolore = !v.dolore; }); };
azioni.sostituisci = (b, d) => {
  const s = corrente(), v = voceDi(s, d.uid), lista = sostituzioni(v, S.kv.scheda, s.esercizi.map((x) => x.id));
  apriFoglio('Sostituisci per oggi', () => html`<small>${GRUPPI[v.gruppo]}. La scheda non cambia.</small><div class="scheda lista">${lista.map((x) => riga('sostituisciCon', { uid: d.uid, id: x.id }, x.nome, x.id === v.alternativa ? 'Alternativa indicata nella scheda' : ''))}</div>
    <form data-invio="sostituisciNome" data-uid="${d.uid}">${campoTesto('nome', 'Oppure scrivi un altro esercizio', '', { modo: 'text' })}<button class="btn">Usa questo</button></form>`);
};
function sostituisciCon(uid, x) {
  chiudiFoglio();
  modifica((s) => {
    const i = s.esercizi.findIndex((v) => v.uid === uid), v = s.esercizi[i];
    const n = voceDa({ ...x, serie: v.previste, min: v.min, max: v.max, perGamba: false, secondi: null, superserie: v.superserie }, false);
    s.esercizi[i] = { ...n, uid, nota: v.nota, sostituisce: v.sostituisce || v.nome, idOriginale: v.idOriginale || v.id, alternativa: v.alternativa };
    aperti.add(uid);
  });
}
azioni.sostituisciCon = (b, d) => { const s = corrente(); sostituisciCon(d.uid, sostituzioni(voceDi(s, d.uid), S.kv.scheda).find((x) => x.id === d.id)); };
azioni.sostituisciNome = (f, d) => {
  const nome = f.nome.value.trim().slice(0, 80), v = voceDi(corrente(), d.uid); if (!nome) return;
  // Stesso nome già usato: lo storico continua.
  const gia = S.sedute.flatMap((s) => s.esercizi).find((x) => x.nome.toLowerCase() === nome.toLowerCase());
  sostituisciCon(d.uid, { id: gia?.id || nuovoId(), nome, gruppo: v.gruppo, carico: true, scatto: 2.5, nota: '' });
};

azioni.menuSeduta = () => apriFoglio('Seduta in corso', () => html`<div class="scheda lista">${riga('scartaSeduta', {}, 'Elimina questa seduta', 'I dati inseriti oggi non saranno salvati', 'destra', icona('cestino'))}</div>`);
azioni.scartaSeduta = async () => { chiudiFoglio(); if (await conferma('Eliminare la seduta in corso?', 'Le serie di oggi andranno perse. Storico e carichi precedenti restano.', 'Elimina', true)) { const b = S.kv.bozza; salvaKv('bozza', null); vai('allenamento', true); messaggio('Seduta eliminata', { annulla: () => { salvaKv('bozza', b); vai('seduta'); } }); } };

// Cardio della seduta
azioni.cardioSeduta = () => {
  const s = S.kv.bozza, c = CARDIO_SEDUTA[s.tipo], x = s.cardio || { durata: c.minuti * 60, kmh: c.tipo === 'tapis' ? S.kv.cardioStato.kmh : null };
  apriFoglio(c.titolo, () => html`<p class="det">${testoCardio(s.tipo, S.kv.cardioStato)}</p><form data-invio="cardioSedutaSalva">
    <div class="due">${campoTesto('durata', 'Durata', perDurata(x.durata), { unita: 'min' })}${campoTesto('sforzo', 'Sforzo (1-10)', perCampo(x.sforzo), { modo: 'numeric' })}</div>
    ${c.tipo === 'tapis' ? campoTesto('kmh', 'Velocità', perCampo(x.kmh), { unita: 'km/h' }) : ''}
    <div class="due">${campoTesto('fcMedia', 'Battito medio', perCampo(x.fcMedia), { modo: 'numeric', unita: 'bpm' })}${campoTesto('fcMax', 'Battito massimo', perCampo(x.fcMax), { modo: 'numeric', unita: 'bpm' })}</div>
    <p class="errore-testo" id="errore"></p><button class="btn primario">Salva cardio</button>${s.cardio ? html`<button type="button" class="btn pericolo" data-az="cardioSedutaTogli">${icona('cestino')}Togli</button>` : ''}</form>
    <div class="avviso stop">${icona('avviso')}<div>${AVVISO_MEDICO}</div></div>`);
};
azioni.cardioSedutaSalva = (f) => {
  const sec = leggiDurata(f.durata.value);
  if (!sec || sec > 4 * 3600) { document.querySelector('#errore').innerHTML = html`${icona('avviso')}Inserisci la durata in minuti.`; return; }
  chiudiFoglio();
  modifica((s) => { s.cardio = { durata: sec, sforzo: numeroTra(f.sforzo.value, 1, 10), kmh: f.kmh ? numeroTra(f.kmh.value, 0.5, 20) : null, fcMedia: numeroTra(f.fcMedia.value, 30, 240), fcMax: numeroTra(f.fcMax.value, 30, 240) }; });
};
azioni.cardioSedutaTogli = () => { chiudiFoglio(); modifica((s) => { s.cardio = null; }); };

azioni.concludi = async () => {
  const s = S.kv.bozza, f = P.serieFatte(s), manca = s.esercizi.filter((v) => !v.saltato).reduce((t, v) => t + v.serie.length, 0) - f;
  if (!f && !s.cardio) return messaggio('Segna almeno una serie prima di terminare');
  if (manca > 0 && !(await conferma('Terminare la seduta?', manca === 1 ? "C'è 1 serie non segnata." : `Ci sono ${manca} serie non segnate.`, 'Termina'))) return;
  const ora = Date.now(), fine = copia(s), t = CARDIO_SEDUTA[s.tipo]?.tipo, kv = {};
  // Una seduta dimenticata aperta non deve risultare lunga giorni: oltre 4 ore la durata resta da indicare.
  fine.fine = ora - s.inizio > 4 * 3600e3 ? s.inizio + 3600e3 : ora; fine.cardio = null;
  const c = s.cardio && { id: nuovoId(), sedutaId: s.id, tipo: t, inizio: fine.fine - s.cardio.durata * 1000, giorno: s.giorno, distanza: null, kcal: null, note: '', fonte: 'seduta', ...s.cardio };
  if (!S.kv.cicloInizio && !s.leggera) kv.cicloInizio = s.giorno;
  if (c && s.tipo === 'A' && !S.kv.cardioStato.cyclette.dal) kv.cardioStato = { ...S.kv.cardioStato, cyclette: { ...S.kv.cardioStato.cyclette, dal: s.giorno } };
  if (c?.kmh) kv.cardioStato = { ...(kv.cardioStato || S.kv.cardioStato), kmh: Math.min(5, c.kmh) };
  await concludiSeduta(fine, c, kv);
  aperti.clear(); vai('storico/' + s.id, true);
  const sug = [...new Set(fine.esercizi.map((v) => v.id))];
  apriFoglio('Seduta salvata', () => {
    const l = sug.map(suggerimentoAperto).filter((x) => x && x.sedutaId === s.id);
    return html`<div class="valori blocco tono"><div><span class="medio">${durata((fine.fine - fine.inizio) / 1000)}</span><small>durata</small></div><div><span class="medio">${P.serieFatte(fine)}</span><small>serie</small></div><div><span class="medio">${num(P.volume(fine), 0)}</span><small>kg di volume</small></div></div>
      ${ora - s.inizio > 4 * 3600e3 ? html`<div class="avviso">${icona('info')}<div>La seduta è rimasta aperta a lungo: controlla la durata nello storico.</div></div>` : ''}
      ${l.length ? html`<h3>Per la prossima volta</h3>${l.map((x) => schedaSug(x))}` : html`<p class="det">Nessuna modifica suggerita: continua con gli stessi carichi.</p>`}<button class="btn primario" data-az="chiudi">Fatto</button>`;
  });
  scoppio(null, true);
};

// ---------- Storico ----------
viste.storico = (id) => (id ? dettaglio(id) : {
  titolo: 'Storico', indietro: 'allenamento', corpo: S.sedute.length ? html`<section class="scheda lista">${[...S.sedute].sort((a, b) => b.inizio - a.inizio).map((s) => html`<button class="riga" data-az="vai" data-a="storico/${s.id}">${pillola(s.tipo)}<span class="cresci"><b>${dataRelativa(s.giorno)}</b><small>${durata((s.fine - s.inizio) / 1000)} · ${P.serieFatte(s)} serie · ${num(P.volume(s), 0)} kg${s.leggera ? ' · leggera' : ''}</small></span>${icona('destra')}</button>`)}</section>`
    : vuoto('storico', 'Nessuna seduta', 'Quando termini un allenamento lo trovi qui, con serie, carichi e volume.', html`<button class="btn primario" data-az="vai" data-a="allenamento">Scegli una seduta</button>`),
});
function dettaglio(id) {
  const s = S.sedute.find((x) => x.id === id);
  if (!s) { vai('storico', true); return null; }
  cambia(id);
  const c = S.cardio.filter((x) => x.sedutaId === id);
  return { titolo: nomeAllenamento(s.tipo), stretto: true, tipo: s.tipo, indietro: 'storico', destra: bottoneAnnulla(), corpo: html`
    <section class="scheda blocco tono"><div class="capo"><div><h3>${dataLunga(s.giorno)}</h3>${s.leggera ? html`<small>Settimana leggera</small>` : ''}</div>${pillola(s.tipo)}</div>
      <div class="valori"><div><span class="medio">${durata((s.fine - s.inizio) / 1000)}</span><small>durata</small></div><div><span class="medio">${P.serieFatte(s)}</span><small>serie</small></div><div><span class="medio">${num(P.volume(s), 0)}</span><small>kg di volume</small></div></div>
      ${c.map((x) => html`<small>Cardio: ${durata(x.durata)}${x.sforzo ? `, sforzo ${x.sforzo} su 10` : ''}</small>`)}
      <div class="due"><button class="btn" data-az="dataSeduta">${icona('modifica')}Durata</button><button class="btn" data-az="pdfSeduta" data-id="${id}">${icona('condividi')}PDF</button></div></section>
    <p class="sezione">Tocca un esercizio per vederlo o correggerlo</p>
    ${corpoSeduta(s)}
    <label class="campo"><span>Nota della seduta</span><textarea data-campo="notaSeduta" rows="2">${s.note}</textarea></label>
    <button class="btn pericolo" data-az="eliminaSeduta" data-id="${id}">${icona('cestino')}Elimina seduta</button>` };
}
azioni.dataSeduta = () => { const s = corrente(); apriFoglio('Data e durata', () => html`<form data-invio="dataSedutaSalva">${campoTesto('inizio', 'Inizio', perDataOra(s.inizio), { tipo: 'datetime-local' })}${campoTesto('durata', 'Durata', perDurata((s.fine - s.inizio) / 1000).split(':').slice(0, -1).join(':') || perDurata((s.fine - s.inizio) / 1000), { unita: 'min' })}<p class="errore-testo" id="errore"></p><button class="btn primario">Salva</button></form>`); const f = document.querySelector('#foglio form'); f.durata.value = Math.round((s.fine - s.inizio) / 60e3); };
azioni.dataSedutaSalva = (f) => {
  const t = new Date(f.inizio.value).getTime(), sec = leggiDurata(f.durata.value);
  if (!Number.isFinite(t) || !sec || sec > 12 * 3600) { document.querySelector('#errore').innerHTML = html`${icona('avviso')}Controlla data e durata.`; return; }
  chiudiFoglio(); modifica((s) => { s.inizio = t; s.fine = t + sec * 1000; s.giorno = giorno(new Date(t)); });
  const c = S.cardio.filter((x) => x.sedutaId === corrente().id); for (const x of c) { x.giorno = corrente().giorno; x.inizio = corrente().fine - x.durata * 1000; } if (c.length) salva('cardio', ...c);
};
azioni.eliminaSeduta = async (b, d) => {
  if (!(await conferma('Eliminare la seduta?', 'Sparirà dallo storico insieme al suo cardio.', 'Elimina', true))) return;
  const c = S.cardio.filter((x) => x.sedutaId === d.id).map((x) => x.id), r1 = elimina('sedute', d.id), r2 = c.length ? elimina('cardio', ...c) : () => {};
  vai('storico', true); messaggio('Seduta eliminata', { annulla: () => { r1(); r2(); disegna(); } });
};
azioni.pdfSeduta = async (b, d) => { b.disabled = true; try { await (await import('../pdf.js')).pdfSeduta(S.sedute.find((s) => s.id === d.id), S.cardio.filter((c) => c.sedutaId === d.id)); } catch (e) { if (e?.name !== 'AbortError') messaggio('PDF non creato. Riprova.', { errore: true }); } b.disabled = false; };
azioni.pdfScheda = async (b) => { b.disabled = true; try { await (await import('../pdf.js')).pdfScheda(S.kv.scheda); } catch (e) { if (e?.name !== 'AbortError') messaggio('PDF non creato. Riprova.', { errore: true }); } b.disabled = false; };

// ---------- Editor della scheda ----------
let schedaAperta = 'A', schedaPrec = [];
function modificaScheda(f, testo) { schedaPrec.push(copia(S.kv.scheda)); if (schedaPrec.length > 20) schedaPrec.shift(); f(S.kv.scheda.find((s) => s.id === schedaAperta)); salvaKv('scheda'); disegna(); if (testo) messaggio(testo, { annulla: annullaScheda }); }
function annullaScheda() { if (schedaPrec.length) { salvaKv('scheda', schedaPrec.pop()); disegna(); } }
azioni.annullaScheda = annullaScheda;
viste.scheda = () => {
  const s = S.kv.scheda.find((x) => x.id === schedaAperta) || S.kv.scheda[0];
  return { titolo: 'Scheda', indietro: 'allenamento', destra: html`<button class="tondo" data-az="annullaScheda" aria-label="Annulla ultima modifica" ${schedaPrec.length ? '' : html`disabled style="opacity:.4"`}>${icona('annulla')}</button>`, corpo: html`
    ${segmenti('schedaTab', S.kv.scheda.map((x) => [x.id, x.id]), s.id, 'Seduta')}
    <div class="capo"><div><h2>${nomeAllenamento(s.id)}</h2><small>${s.esercizi.length} esercizi, ${seriePerSeduta(s)} serie. Le modifiche valgono dalla prossima seduta e non cambiano lo storico.</small></div></div>
    ${s.esercizi.length ? html`<section class="scheda lista">${s.esercizi.map((e, i) => html`<div class="riga" style="gap:0"><button class="cresci" data-az="editEs" data-id="${e.id}"><b>${nomeEs(e)}</b><small>${volumeTesto(e)} · ${GRUPPI[e.gruppo]}${e.superserie ? ' · superserie' : ''}</small></button>
      <button class="tondo" data-az="sposta" data-i="${i}" data-v="-1" aria-label="Sposta su ${nomeEs(e)}" ${i ? '' : html`disabled style="opacity:.3"`}>${icona('su')}</button><button class="tondo" data-az="sposta" data-i="${i}" data-v="1" aria-label="Sposta giù ${nomeEs(e)}" ${i < s.esercizi.length - 1 ? '' : html`disabled style="opacity:.3"`}>${icona('giu')}</button></div>`)}</section>` : vuoto('pesi', 'Nessun esercizio', 'Aggiungi il primo esercizio di questa seduta.')}
    <button class="btn primario" data-az="editEs">${icona('piu')}Aggiungi esercizio</button><button class="btn" data-az="pdfScheda">${icona('condividi')}Esporta la scheda in PDF</button>` };
};
azioni.schedaTab = (b, d) => { schedaAperta = d.v; disegna(); };
azioni.sposta = (b, d) => { modificaScheda((s) => { const i = Number(d.i), [e] = s.esercizi.splice(i, 1); s.esercizi.splice(i + Number(d.v), 0, e); }); };
azioni.editEs = (b, d) => {
  const s = S.kv.scheda.find((x) => x.id === schedaAperta), i = s.esercizi.findIndex((x) => x.id === d.id), e = s.esercizi[i] || { nome: '', gruppo: 'petto', serie: 3, min: 8, max: 12, scatto: 2.5, carico: true, nota: '' };
  const spunta = (nome, si, testo) => html`<label class="opzione"><input type="checkbox" name="${nome}" ${si ? html`checked` : ''}><span>${testo}</span></label>`;
  const conPrec = i > 0 && e.superserie && s.esercizi[i - 1].superserie === e.superserie;
  apriFoglio(i < 0 ? 'Nuovo esercizio' : 'Modifica esercizio', () => html`<form data-invio="salvaEs" data-id="${d.id || ''}">${campoTesto('nome', 'Nome', nomeEs(e), { modo: 'text' })}
    <label class="campo"><span>Gruppo muscolare</span><select name="gruppo">${Object.entries(GRUPPI).map(([k, t]) => html`<option value="${k}" ${k === e.gruppo ? html`selected` : ''}>${t}</option>`)}</select></label>
    <div class="tre">${campoTesto('serie', 'Serie', e.serie, { modo: 'numeric' })}${campoTesto('min', 'Rip. min', e.min, { modo: 'numeric' })}${campoTesto('max', 'Rip. max', e.max, { modo: 'numeric' })}</div>
    <div class="due">${campoTesto('scatto', 'Scatto minimo', perCampo(e.scatto), { unita: 'kg' })}${campoTesto('secondi', 'Tenuta massima', perCampo(e.secondi), { modo: 'numeric', unita: 's', segnaposto: 'nessuna' })}</div>
    <div>${spunta('carico', e.carico, 'Si usa un carico in kg')}${spunta('perGamba', e.perGamba, 'Ripetizioni per gamba')}${i === 0 || !s.esercizi.length ? '' : spunta('conPrec', conPrec, "In superserie con l'esercizio precedente")}</div>
    <label class="campo"><span>Nota tecnica</span><textarea name="nota" rows="2">${e.nota}</textarea></label><p class="errore-testo" id="errore"></p>
    <button class="btn primario">Salva</button>${i < 0 ? '' : html`<button type="button" class="btn pericolo" data-az="eliminaEs" data-id="${e.id}">${icona('cestino')}Elimina dalla scheda</button>`}</form>`);
};
azioni.salvaEs = (f, d) => {
  const n = (k, a, b) => numeroTra(f[k].value, a, b), nome = f.nome.value.trim().slice(0, 80), serie = n('serie', 1, 20), min = n('min', 1, 200), max = n('max', 1, 200), scatto = n('scatto', 0.1, 50);
  const errore = !nome ? 'Scrivi il nome.' : !serie || !Number.isInteger(serie) ? 'Le serie vanno da 1 a 20.' : !min || !max || min > max ? "Controlla l'intervallo di ripetizioni." : !scatto ? 'Lo scatto va da 0,1 a 50 kg.' : '';
  if (errore) { document.querySelector('#errore').innerHTML = html`${icona('avviso')}${errore}`; return; }
  chiudiFoglio();
  modificaScheda((s) => {
    let i = s.esercizi.findIndex((x) => x.id === d.id);
    if (i < 0) { s.esercizi.push({ id: nuovoId() }); i = s.esercizi.length - 1; }
    const e = Object.assign(s.esercizi[i], { nome, gruppo: f.gruppo.value, serie, min: Math.round(min), max: Math.round(max), scatto, carico: f.carico.checked, perGamba: f.perGamba.checked, secondi: n('secondi', 1, 3600), nota: f.nota.value.trim() }), prec = s.esercizi[i - 1];
    if (f.conPrec?.checked) e.superserie = prec.superserie ||= nuovoId();
    else if (f.conPrec && prec.superserie && prec.superserie === e.superserie) e.superserie = null;
  }, 'Scheda aggiornata');
};
azioni.eliminaEs = (b, d) => { chiudiFoglio(); modificaScheda((s) => { s.esercizi = s.esercizi.filter((e) => e.id !== d.id); }, 'Esercizio eliminato'); };

viste.archivio = () => ({ titolo: 'Programma 3', indietro: 'allenamento', corpo: html`<small>Scheda precedente, in sola lettura.</small>${PROGRAMMA_3.map((s) => html`<section class="scheda"><h2>${s.nome}</h2><table>${s.esercizi.map((e) => html`<tr><td>${e.nome}</td><td style="white-space:nowrap">${e.volume}</td></tr>`)}</table></section>`)}` });
export { ridisegnaFoglio };
