import { S, salvaKv, salvaMisura, esporta, esportaFoto, sostituisci, foto } from '../stato.js';
import { html, num, giorno, numeroTra, perCampo, dataPiena, dataBreve } from '../util.js';
import { LIVELLI, errorePesoObiettivo, etaOggi, quotaAllenamenti, minimoKcal } from '../nutrizione.js';
import { azioni, viste, vai, disegna, apriFoglio, chiudiFoglio, conferma, messaggio, campoTesto, riga } from '../ui.js';
import { icona } from '../icone.js';
import { piano, pesoAttuale } from '../piano.js';
import { crea, leggi } from '../backup.js';
import { GRAFICHE } from '../temi.js';
import { PARTI, accese, nonRiesce } from '../3d/palco.js';
import { condividi } from '../condividi.js';

const errore = (t) => { const e = document.querySelector('#errore'); e.innerHTML = html`${icona('avviso')}${t}`; e.scrollIntoView({ block: 'center' }); };
function moduloProfilo(p, primo) {
  const radio = (nome, voci, v) => html`<div class="segmenti">${voci.map(([k, t]) => html`<button type="button" data-az="scegliVal" data-nome="${nome}" data-v="${k}" aria-pressed="${String(k === v)}">${t}</button>`)}</div><input type="hidden" name="${nome}" value="${v || ''}">`;
  return html`<form data-invio="salvaProfilo" data-primo="${primo ? 1 : ''}" style="display:flex;flex-direction:column;gap:14px">
    <div class="campo"><span>Sesso (serve per il metabolismo basale)</span>${radio('sesso', [['M', 'Uomo'], ['F', 'Donna']], p.sesso)}</div>
    <div class="due">${campoTesto('eta', 'Età', perCampo(p.eta), { modo: 'numeric', unita: 'anni' })}${campoTesto('altezza', 'Altezza', perCampo(p.altezza), { unita: 'cm' })}</div>
    <div class="due">${campoTesto('peso', 'Peso', perCampo(p.peso), { unita: 'kg' })}${campoTesto('pesoObiettivo', 'Peso obiettivo', perCampo(p.pesoObiettivo), { unita: 'kg', segnaposto: 'facoltativo' })}</div>
    ${primo ? campoTesto('girovita', 'Girovita', '', { unita: 'cm', segnaposto: 'facoltativo' }) : ''}
    <label class="campo"><span>Attività quotidiana, esclusi gli allenamenti</span><select name="attivita"><option value="">Scegli</option>${LIVELLI.map((l) => html`<option value="${l.v}" ${l.v === p.attivita ? html`selected` : ''}>${l.nome}: ${l.det}</option>`)}</select></label>
    <p class="errore-testo" id="errore" role="alert"></p><button class="btn primario">${primo ? 'Inizia a usare l\'app' : 'Salva'}</button></form>`;
}
azioni.scegliVal = (b, d) => { const f = b.closest('form'); f[d.nome].value = d.v; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', String(x === b)); };
viste.avvio = () => ({ titolo: 'Benvenuto', senzaBarra: true, corpo: html`<p class="det">Questi dati servono a stimare calorie e proteine. Restano solo su questo iPhone e li puoi cambiare nelle Impostazioni.</p>${moduloProfilo({}, true)}
  <button class="btn" data-az="importa">Ho già un backup da importare</button><small>I valori sono stime e non sostituiscono medico o dietista.</small>` });
azioni.salvaProfilo = async (f, d) => {
  const n = (k, a, b) => numeroTra(f[k].value, a, b), p = { sesso: f.sesso.value, eta: n('eta', 10, 110), altezza: n('altezza', 100, 230), peso: n('peso', 25, 350), pesoObiettivo: n('pesoObiettivo', 20, 350), attivita: Number(f.attivita.value) || null };
  if (!p.sesso) return errore('Scegli il sesso.');
  if (!p.eta || !Number.isInteger(p.eta)) return errore("Inserisci l'età in anni.");
  if (!p.altezza) return errore("Inserisci l'altezza in centimetri, tra 100 e 230.");
  if (!p.peso) return errore('Inserisci il peso in chili.');
  if (f.pesoObiettivo.value.trim() && !p.pesoObiettivo) return errore('Il peso obiettivo non è valido.');
  const e = errorePesoObiettivo(p.pesoObiettivo, p.altezza); if (e) return errore(e);
  if (!p.attivita) return errore('Scegli il livello di attività quotidiana.');
  const vita = f.girovita ? n('girovita', 40, 250) : null;
  if (f.girovita?.value.trim() && !vita) return errore('Il girovita non è valido.');
  const g = giorno(), vecchio = S.kv.profilo;
  p.etaAl = vecchio && etaOggi(vecchio) === p.eta ? vecchio.etaAl : g; if (p.etaAl !== g) p.eta = vecchio.eta;
  await salvaKv('profilo', p);
  if (!vecchio || p.peso !== vecchio.peso) salvaMisura(g, { peso: p.peso, ...(vita ? { girovita: vita } : {}) });
  if (!S.kv.obiettivi.dal) { S.kv.obiettivi.dal = g; await salvaKv('obiettivi'); }
  navigator.storage?.persist?.().catch(() => {});
  if (d.primo) vai('oggi', true); else { chiudiFoglio(); disegna(); messaggio('Dati aggiornati'); }
};
azioni.modificaProfilo = () => { const p = S.kv.profilo; apriFoglio('Dati personali', () => moduloProfilo({ ...p, eta: etaOggi(p) })); };

viste.impostazioni = () => {
  const p = piano(), pr = S.kv.profilo, peso = pesoAttuale(), u = S.kv.ultimoBackup;
  return { titolo: 'Impostazioni', indietro: 'oggi', corpo: html`
    <section class="scheda lista">${riga('modificaProfilo', {}, 'Dati personali', `${etaOggi(pr)} anni, ${num(pr.altezza)} cm, ${num(pr.peso)} kg`)}${riga('modificaObiettivi', {}, 'Obiettivi', `${num(p.kcal, 0)} kcal, ${num(p.proteine, 0)} g di proteine`)}${riga('comeCalcolo', {}, 'Come sono calcolati', 'Fabbisogno, allenamenti, deficit')}</section>
    ${Math.abs(peso - pr.peso) >= 1 ? html`<section class="scheda"><p class="det">Gli obiettivi usano ${num(pr.peso)} kg. L'ultima pesata è ${num(peso)} kg.</p><button class="btn" data-az="ricalcola">Ricalcola con ${num(peso)} kg</button></section>` : ''}
    <section class="scheda"><h2>Grafica</h2><div class="grafiche" role="group" aria-label="Grafica">${GRAFICHE.map(([k, n]) => html`<button data-az="grafica" data-v="${k}" aria-pressed="${String(k === S.kv.grafica)}"><span class="cornice"><span class="anteprima" data-grafica="${k}" aria-hidden="true"><b><u></u><u></u><u></u></b></span></span>${n}</button>`)}</div></section>
    <section class="scheda"><h2>Grafica 3D</h2><div>${PARTI.map(([k, n, det]) => html`<button class="riga interruttore" role="switch" aria-checked="${String(accese()[k])}" data-az="grafica3d" data-v="${k}"><span class="cresci"><b>${n}</b><small>${det}</small></span><span class="leva" aria-hidden="true"></span></button>`)}</div>${nonRiesce() ? html`<small>Su questo iPhone il 3D non è disponibile ora: l'app mostra la versione senza 3D.</small>` : ''}</section>
    <section class="scheda blocco"><h2>Backup</h2><small>${u ? `Ultimo backup: ${dataPiena(giorno(new Date(u)))}, ore ${new Date(u).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}` : 'Nessun backup creato finora.'}</small>
      <div class="avviso">${icona('avviso')}<div>I dati stanno solo su questo iPhone. Rimuovere l'app dalla Home o cancellare i dati di Safari può eliminare tutto.</div></div>
      ${foto.size ? html`<label class="opzione"><input type="checkbox" id="conFoto"><span class="cresci"><b>Includi le mie foto</b><small>${foto.size === 1 ? 'Una foto' : `${foto.size} foto`} degli esercizi: il file diventa più grande</small></span></label>` : ''}
      <button class="btn primario" data-az="esporta">${icona('condividi')}Esporta backup</button><small>Nel foglio di condivisione scegli "Salva su File" e poi "Su iPhone".</small><button class="btn" data-az="importa">${icona('importa')}Importa backup</button></section>
    <section class="scheda"><h3>Nota</h3><p class="det">I valori sono stime. L'app non sostituisce medico o dietista.</p><small>Prodotti confezionati: Open Food Facts, licenza ODbL. Alimenti comuni: vedi app/FONTI.md nel repository.</small></section>` };
};
azioni.grafica = async (b, d) => { if (d.v === S.kv.grafica) return; const fatto = salvaKv('grafica', d.v); disegna(); await fatto; };
azioni.grafica3d = async (b, d) => { const v = accese(), fatto = salvaKv('grafica3d', { ...v, [d.v]: !v[d.v] }); b.setAttribute('aria-checked', String(!v[d.v])); await fatto; };
azioni.ricalcola = async () => { await salvaKv('profilo', { ...S.kv.profilo, peso: pesoAttuale() }); disegna(); messaggio('Obiettivi ricalcolati'); };
azioni.comeCalcolo = () => { const p = piano(), r = (a, b) => html`<tr><td>${a}</td><td>${b}</td></tr>`; apriFoglio('Come sono calcolati', () => html`<p class="det">Sono stime, da correggere con l'andamento reale del peso.</p><table>
  ${r('Metabolismo basale (Mifflin-St Jeor)', `${num(p.bmr, 0)} kcal`)}${r(`Con attività quotidiana × ${num(S.kv.profilo.attivita, 2)}`, `${num(p.base, 0)} kcal`)}${r('Quota media per gli allenamenti', `+ ${num(p.quota, 0)} kcal`)}${r('Fabbisogno stimato', `${num(p.fabbisogno, 0)} kcal`)}${r('Deficit', `– ${num(p.deficit, 0)} kcal`)}${S.kv.obiettivi.adeguamento ? r('Adeguamenti accettati', `${num(S.kv.obiettivi.adeguamento, 0)} kcal`) : ''}${r('Minimo previsto', `${num(p.minimo, 0)} kcal`)}${r('Obiettivo', html`<b>${num(p.kcal, 0)} kcal</b>`)}${r('Proteine', `${num(p.proteine, 0)} g`)}${r('Grassi', `${num(p.grassi, 0)} g`)}${r('Carboidrati', `${num(p.carboidrati, 0)} g`)}${r('Fibre', `${num(p.fibre, 0)} g`)}</table>
  ${p.motivo ? html`<div class="avviso">${icona('info')}<div>${p.motivo}</div></div>` : html`<small>Ritmo atteso: 0,25-0,5% del peso a settimana.</small>`}${p.limitato ? html`<div class="avviso">${icona('info')}<div>Il calcolo scenderebbe sotto il minimo previsto: l'obiettivo si ferma lì.</div></div>` : ''}<small>La quota allenamenti stima 3 sedute a settimana. Le calorie di corsa e cardio registrate sono indicative e non aumentano quelle da mangiare.</small>`); };
azioni.modificaObiettivi = () => { const o = S.kv.obiettivi, p = piano(); apriFoglio('Obiettivi', () => html`<form data-invio="salvaObiettivi">
  ${campoTesto('kcal', 'Calorie al giorno', perCampo(o.kcalManuali), { modo: 'numeric', unita: 'kcal', segnaposto: `${p.kcal} (calcolate)` })}${campoTesto('proteine', 'Proteine al giorno', perCampo(o.proteineManuali), { modo: 'numeric', unita: 'g', segnaposto: `${p.proteine} (calcolate)` })}
  ${campoTesto('quota', 'Quota media per gli allenamenti', perCampo(o.quota), { modo: 'numeric', unita: 'kcal', segnaposto: `${quotaAllenamenti(S.kv.profilo.peso)} (stimata)` })}<small>Lascia vuoto un campo per usare il valore calcolato. Minimo: ${num(p.minimo, 0)} kcal.</small><p class="errore-testo" id="errore" role="alert"></p><button class="btn primario">Salva</button></form>`); };
azioni.salvaObiettivi = async (f) => {
  const leggi1 = (k, a, b) => (f[k].value.trim() ? numeroTra(f[k].value, a, b) : undefined), kcal = leggi1('kcal', 500, 8000), pro = leggi1('proteine', 20, 400), quota = leggi1('quota', 0, 1500), min = piano().minimo;
  if (kcal === null || pro === null || quota === null) return errore('Controlla i valori inseriti.');
  if (kcal && kcal < min) return errore(`Il minimo previsto è ${num(min, 0)} kcal: non può essere più basso del metabolismo basale${minimoKcal(S.kv.profilo) > min - 1 ? ` né di ${S.kv.profilo.sesso === 'M' ? '1.500' : '1.200'} kcal` : ''}.`);
  const o = S.kv.obiettivi, cambia = (kcal ?? null) !== o.kcalManuali || (quota ?? null) !== o.quota;
  await salvaKv('obiettivi', { ...o, kcalManuali: kcal ?? null, proteineManuali: pro ?? null, quota: quota ?? null, dal: cambia ? giorno() : o.dal });
  chiudiFoglio(); disegna(); messaggio('Obiettivi aggiornati');
};

// ---------- Backup ----------
azioni.esporta = async (b) => {
  const conFoto = !!document.querySelector('#conFoto')?.checked;
  b.disabled = true;
  try {
    const ora = new Date(), prima = S.kv.ultimoBackup;
    await salvaKv('ultimoBackup', ora.toISOString());
    const ok = await condividi(new Blob([JSON.stringify(crea(await esporta(), ora, conFoto ? await esportaFoto() : []))], { type: 'application/json' }), `gym-tracker-backup-${giorno(ora)}.json`);
    if (!ok) await salvaKv('ultimoBackup', prima);
    disegna(); messaggio(ok ? 'Backup creato' : 'Backup annullato');
  } catch { b.disabled = false; messaggio('Backup non creato. Riprova.', { errore: true }); }
};
/** Apre il selettore di file e ne restituisce il contenuto. */
export function scegliFile(accetta, multipli = false) {
  document.querySelector('#file')?.remove();
  const i = Object.assign(document.createElement('input'), { type: 'file', id: 'file', accept: accetta, multiple: multipli, className: 'nascosto', tabIndex: -1 });
  // Con un foglio aperto il resto della pagina è inerte: il selettore va al suo interno.
  i.setAttribute('aria-hidden', 'true'); (document.querySelector('dialog[open]') || document.body).append(i);
  return new Promise((ok) => { i.onchange = () => { ok([...i.files]); i.remove(); }; i.oncancel = () => { ok([]); i.remove(); }; i.click(); });
}
azioni.importa = async () => {
  const [f] = await scegliFile('.json,application/json'); if (!f) return;
  let r;
  try { if (f.size > 100e6) throw new Error('Il file è troppo grande.'); r = leggi(await f.text()); } catch (e) { apriFoglio('Backup non importato', () => html`<div class="avviso stop">${icona('avviso')}<div>${e.message}<br>I tuoi dati non sono stati modificati.</div></div><button class="btn primario" data-az="chiudi">Ho capito</button>`); return; }
  const a = r.anteprima, riga2 = (t, v) => html`<tr><td>${t}</td><td>${v}</td></tr>`;
  daImportare = r;
  apriFoglio('Anteprima del backup', () => html`<table>${riga2('Creato il', a.creato && !Number.isNaN(Date.parse(a.creato)) ? dataPiena(giorno(new Date(a.creato))) : '–')}${riga2('Periodo', a.dal ? `${dataBreve(a.dal)} – ${dataPiena(a.al)}` : 'nessun dato')}${riga2('Sedute', a.sedute)}${riga2('Cardio e corse', a.cardio)}${riga2('Voci del diario', a.diario)}${riga2('Giorni con misure', a.misure)}${riga2('Alimenti tuoi', a.alimenti)}${riga2('Pasti salvati', a.pasti)}${riga2('Foto degli esercizi', a.foto)}</table><p class="det">Importandolo sostituisci tutti i dati attuali.${foto.size ? (a.foto ? ' Le foto del backup prendono il posto di quelle degli stessi esercizi, le altre restano.' : ' Le tue foto degli esercizi restano.') : ''}</p><button class="btn primario" data-az="importaOra">Importa e sostituisci</button><button class="btn" data-az="chiudi">Annulla</button>`, { chiusura: () => { daImportare = null; } });
};
let daImportare = null;
azioni.importaOra = async () => {
  const b = daImportare;
  if (!b || !(await conferma('Sostituire tutti i dati?', 'I dati presenti ora sull\'iPhone saranno sostituiti da quelli del backup.', 'Sostituisci', true))) return;
  try { await sostituisci(b.dati, b.foto); chiudiFoglio(); vai(S.kv.profilo ? 'oggi' : 'avvio', true); messaggio('Backup importato'); } catch { messaggio('Importazione non riuscita: i dati di prima sono intatti.', { errore: true }); }
};
