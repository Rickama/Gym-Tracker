// Scheda precaricata, archivio "Programma 3" e catalogo per le sostituzioni.
import { copia, normalizza } from './util.js';

export const GRUPPI = {
  petto: 'Petto', spalle: 'Spalle', tricipiti: 'Tricipiti', schiena: 'Schiena', bicipiti: 'Bicipiti',
  avambracci: 'Avambracci', quadricipiti: 'Quadricipiti', femorali: 'Femorali', polpacci: 'Polpacci', addome: 'Addome',
};
/** carico: true = si registrano i kg; false = esercizio senza carico. secondi = tenuta massima abbinata (plank). */
const e = (id, nome, gruppo, serie, min, max, nota, extra = {}) =>
  ({ id, nome, gruppo, serie, min, max, nota, carico: true, scatto: 2.5, ...extra });

const SQUAT = ['Dumbbell squat', 'Goblet squat con kettlebell'];
/** Nome da mostrare. Il goblet squat può essere salvato con il nome di prima: cambia solo ciò che si vede, i dati restano. */
export const nomeEs = (x) => (x.id === 'dumbbell-squat' && x.nome === SQUAT[0] ? SQUAT[1] : x.nome);
/** Gli allenamenti si chiamano solo con la lettera; il nome salvato nei dati non si mostra. */
export const nomeAllenamento = (tipo) => `Allenamento ${tipo}`;

const SCHEDA = [
  { id: 'A', nome: 'Petto e spalle', esercizi: [
    e('panca-inclinata', 'Distensioni su panca inclinata', 'petto', 4, 8, 12, 'Scapole ferme, discesa controllata'),
    e('croci-manubri', 'Croci con manubri su panca', 'petto', 3, 8, 12, "Gomiti poco flessi, senza forzare l'allungamento"),
    e('peck-deck', 'Peck deck', 'petto', 2, 20, 25, 'Pump, contrazione di un secondo'),
    e('shoulder-press', 'Shoulder press', 'spalle', 3, 8, 12, 'Schiena appoggiata, non inarcare'),
    e('alzate-laterali', 'Alzate laterali con manubri', 'spalle', 3, 12, 15, "Sali fino all'altezza delle spalle, senza slancio"),
    e('abdominal-machine', 'Abdominal machine', 'addome', 3, 10, 15, 'Muovi il busto, non tirare con le braccia'),
    e('crunch-plank', 'Crunch a terra + plank', 'addome', 3, 10, 15, 'Registra ripetizioni e secondi', { carico: false, secondi: 60 }),
  ] },
  { id: 'B', nome: 'Schiena, bicipiti, avambracci', esercizi: [
    e('lat-inversa', 'Lat machine presa inversa', 'schiena', 4, 8, 12, 'Petto alto, gomiti verso i fianchi'),
    e('pulley-basso', 'Pulley basso', 'schiena', 3, 8, 12, "Busto fermo, tira verso l'addome"),
    e('rematore-appoggio', 'Rematore con petto in appoggio', 'schiena', 3, 8, 12, 'Petto sempre a contatto'),
    e('croci-inverse', 'Croci inverse', 'spalle', 3, 12, 15, 'Carico leggero, apri con i gomiti'),
    e('curl-inclinata', 'Curl con manubri su inclinata', 'bicipiti', 3, 8, 12, 'Braccia distese in basso, spalle ferme'),
    e('hammer', 'Curl a presa neutra (hammer)', 'bicipiti', 3, 10, 12, 'Polsi dritti'),
    e('curl-ez', 'Curl con bilanciere EZ', 'bicipiti', 2, 20, 25, 'Pump, senza oscillare'),
    e('curl-inverso-ez', 'Curl inverso con bilanciere EZ', 'avambracci', 3, 10, 15, 'Palmi in basso, polsi dritti', { superserie: 'avambracci' }),
    e('curl-polsi', 'Curl dei polsi', 'avambracci', 3, 12, 15, 'Avambracci appoggiati, movimento lento', { superserie: 'avambracci' }),
  ] },
  { id: 'C', nome: 'Gambe, richiamo petto, tricipiti', esercizi: [
    e('dumbbell-squat', SQUAT[1], 'quadricipiti', 3, 8, 12, 'Piedi stabili, schiena neutra'),
    e('leg-curl', 'Leg curl', 'femorali', 4, 8, 12, 'Ritorno in 2-3 secondi'),
    e('leg-extension', 'Leg extension', 'quadricipiti', 2, 12, 15, 'Salita controllata, senza colpi'),
    e('affondi', 'Affondi frontali con manubri', 'quadricipiti', 2, 10, 12, 'Busto stabile', { perGamba: true }),
    e('calf-machine', 'Calf machine', 'polpacci', 3, 10, 15, 'Pausa di un secondo in alto'),
    e('chest-press', 'Chest press', 'petto', 3, 8, 12, 'Spalle basse, scapole ferme'),
    e('push-down', 'Push down ai cavi', 'tricipiti', 3, 10, 12, 'Gomiti fermi vicino al busto'),
    e('estensioni-cavo', 'Estensioni tricipiti al cavo sopra la testa', 'tricipiti', 3, 10, 15, 'Gomiti fermi'),
    e('tricipiti-panca', 'Tricipiti alla panca', 'tricipiti', 3, 10, 12, 'Non scendere oltre il punto comodo per le spalle; alternativa: push down con corda', { carico: false, alternativa: 'push-down-corda' }),
  ] },
];
export const schedaIniziale = () => copia(SCHEDA);

const r = (nome, volume) => ({ nome, volume });
/** Sola lettura. */
export const PROGRAMMA_3 = [
  { nome: 'Sessione 1', esercizi: [r('Panca inclinata', '4 × 8-12'), r('Croci manubri', '3 × 8-12'), r('Peck deck', '2 × 20-25'), r('Shoulder press', '3 × 8-12'), r('Alzate frontali', '3 × 10-12'), r('Croci inverse', '3 × 10'), r('Push down', '3 × 10-12'), r('Tricipiti alla panca', '3 × 10-12'), r('Abdominal machine', '3 × 10-15'), r('Sit-up con torsione', '3 × 10-15')] },
  { nome: 'Sessione 2', esercizi: [r('Lat machine inversa', '4 × 8-12'), r('Pulley basso', '3 × 8-12'), r('Curl su inclinata', '3 × 8-12'), r('Curl presa neutra', '3 × 10-12'), r('Curl EZ', '2 × 20-25'), r('Abdominal machine', '3 × 10-15'), r('Sit-up con torsione', '3 × 10-15')] },
  { nome: 'Sessione 3', esercizi: [r('Dumbbell squat', '4 × 8-12'), r('Leg extension', '3 × 8-12'), r('Leg curl', '3 × 8-12'), r('Affondi', '3 × 10-12'), r('Calf machine', '3 × 10-12'), r('Russian twist', '3 × 15-20'), r("Crunch + plank 1'", '3 × 10-15')] },
];

/** Alternative oltre agli esercizi della scheda. Lo stacco rumeno è escluso per scelta. */
const ALTRI = [
  ['push-down-corda', 'Push down con corda', 'tricipiti'], ['panca-piana-manubri', 'Panca piana con manubri', 'petto'],
  ['croci-cavi', 'Croci ai cavi', 'petto'], ['alzate-cavo', 'Alzate laterali al cavo', 'spalle'],
  ['alzate-frontali', 'Alzate frontali', 'spalle'], ['face-pull', 'Face pull al cavo', 'spalle'],
  ['lat-avanti', 'Lat machine avanti', 'schiena'], ['rematore-manubrio', 'Rematore con manubrio', 'schiena'],
  ['curl-cavo', 'Curl al cavo basso', 'bicipiti'], ['curl-panca-scott', 'Curl alla panca Scott', 'bicipiti'],
  ['curl-inverso-cavo', 'Curl inverso al cavo', 'avambracci'], ['polsi-cavo', 'Curl dei polsi al cavo', 'avambracci'],
  ['leg-press', 'Leg press', 'quadricipiti'], ['step-up', 'Salite sulla panca con manubri', 'quadricipiti'],
  ['leg-curl-seduto', 'Leg curl da seduto', 'femorali'], ['calf-pressa', 'Calf alla pressa', 'polpacci'],
  ['calf-seduto', 'Calf da seduto', 'polpacci'], ['crunch-cavo', 'Crunch al cavo', 'addome'],
  ['russian-twist', 'Russian twist', 'addome', false], ['sit-up-torsione', 'Sit-up con torsione', 'addome', false],
];
export const vietato = (nome) => /stacc\w*\s+(\w+\s+)?r[ou]m|romanian/.test(normalizza(nome));

export function sostituzioni(es, scheda, giaPresenti = []) {
  const tutti = [
    ...scheda.flatMap((s) => s.esercizi.map((x) => ({ id: x.id, nome: nomeEs(x), gruppo: x.gruppo, carico: x.carico, scatto: x.scatto, nota: x.nota }))),
    ...ALTRI.map(([id, nome, gruppo, carico = true]) => ({ id, nome, gruppo, carico, scatto: 2.5, nota: '' })),
  ];
  const visti = new Set([es.id, ...giaPresenti]);
  return tutti
    .filter((x) => x.gruppo === es.gruppo && !vietato(x.nome) && !visti.has(x.id) && visti.add(x.id))
    .sort((a, b) => (b.id === es.alternativa) - (a.id === es.alternativa));
}
export const seriePerSeduta = (s) => s.esercizi.reduce((t, x) => t + x.serie, 0);
export function seriePerGruppo(scheda) {
  const o = Object.fromEntries(Object.keys(GRUPPI).map((g) => [g, 0]));
  for (const s of scheda) for (const x of s.esercizi) o[x.gruppo] += x.serie;
  return o;
}
export const volumeTesto = (x) => `${x.serie} × ${x.min === x.max ? x.min : `${x.min}-${x.max}`}${x.perGamba ? ' per gamba' : ''}${x.secondi ? ` + fino a ${x.secondi}"` : ''}`;
/** Seduta successiva nella sequenza, in base all'ultima conclusa. */
export function prossimaSeduta(sedute, scheda) {
  const ids = scheda.map((s) => s.id);
  const ultima = [...sedute].filter((s) => s.fine && ids.includes(s.tipo)).sort((a, b) => a.inizio - b.inizio).at(-1);
  return ultima ? ids[(ids.indexOf(ultima.tipo) + 1) % ids.length] : ids[0];
}
