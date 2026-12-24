// Immagini di riferimento degli esercizi, 900 × 600 con posizione iniziale e finale: file in app/esercizi/, testo alternativo e zona da mostrare nella miniatura.
/** id: [testo alternativo, zona della posizione finale (sinistra, alto, destra, basso) sull'immagine]. crunch-plank mostra entrambi gli esercizi. */
const DISEGNI = {
  'abdominal-machine': ['Abdominal machine: seduto con la schiena appoggiata e le mani sulle maniglie accanto alla testa, poi il busto si piega in avanti.', 485, 74, 867, 586],
  affondi: ['Affondi con manubri: in piedi con i manubri lungo i fianchi, poi un passo avanti con il ginocchio dietro vicino a terra.', 548, 138, 802, 586],
  'alzate-frontali': ['Alzate frontali: in piedi con i manubri davanti alle cosce, poi le braccia tese salgono in avanti fino alle spalle, palmi verso il basso.', 523, 15, 827, 586],
  'alzate-laterali': ["Alzate laterali: in piedi con i manubri lungo i fianchi, poi le braccia si aprono di lato fino all'altezza delle spalle.", 461, 72, 889, 529],
  'calf-machine': ["Calf machine: in piedi sulla pedana con i talloni bassi, poi si sale sulle punte dei piedi.", 523, 15, 825, 586],
  'chest-press': ['Chest press: seduto con le maniglie vicino al petto, poi le braccia si distendono in avanti.', 503, 15, 846, 586],
  'croci-inverse': ['Croci inverse, viste di spalle: petto sulla panca inclinata e manubri in basso, poi le braccia si aprono di lato.', 461, 95, 889, 506],
  'croci-manubri': ['Croci con manubri su panca: sdraiato con le braccia aperte, poi i manubri si avvicinano sopra il petto.', 514, 79, 839, 524],
  'crunch-plank': ['Due esercizi. Crunch: a terra con le ginocchia piegate e le mani alla testa, le spalle si sollevano. Plank: corpo dritto in appoggio su avambracci e punte dei piedi.', 78, 197, 889, 403],
  'curl-ez': ["Curl con bilanciere EZ: in piedi con il bilanciere alle cosce, poi i gomiti si piegano e lo portano verso le spalle, palmi verso l'alto.", 544, 15, 806, 586],
  'curl-inclinata': ["Curl su panca inclinata: busto appoggiato e braccia distese in basso, poi i gomiti si piegano e i manubri salgono, palmi verso l'alto.", 467, 43, 889, 558],
  'curl-inverso-ez': ['Curl inverso con bilanciere EZ: in piedi con il bilanciere alle cosce, poi i gomiti si piegano e lo sollevano, palmi verso il basso.', 544, 15, 806, 586],
  'curl-polsi': ["Curl dei polsi con bilanciere: seduto con gli avambracci sulle cosce e i polsi bassi, poi solo i polsi si piegano verso l'alto.", 469, 92, 884, 508],
  'dumbbell-squat': ['Goblet squat: in piedi con una kettlebell tenuta con due mani davanti al petto, poi si scende piegando anche e ginocchia.', 568, 181, 778, 586],
  'estensioni-cavo': ['Estensioni al cavo sopra la testa: di spalle al cavo con i gomiti piegati e le mani dietro la testa, poi le braccia si distendono in alto e in avanti.', 462, 63, 889, 537],
  hammer: ["Curl a presa neutra: in piedi con i manubri lungo i fianchi, poi i gomiti si piegano con i palmi uno verso l'altro.", 561, 15, 784, 586],
  'lat-inversa': ['Lat machine a presa inversa, vista di spalle: seduto con le braccia in alto sulla barra, poi la barra scende al petto, palmi verso di sé.', 538, 20, 810, 585],
  'leg-curl': ['Leg curl: a pancia in giù con le gambe distese, poi le ginocchia si piegano e i talloni salgono.', 514, 123, 836, 476],
  'leg-extension': ['Leg extension: seduto con le ginocchia piegate, poi le gambe si distendono in avanti.', 463, 56, 889, 543],
  'panca-inclinata': ['Distensioni su panca inclinata: sdraiato con il bilanciere vicino al petto, poi le braccia si distendono verso l\'alto.', 461, 29, 889, 577],
  'peck-deck': ['Peck deck: seduto con le braccia aperte sulle leve, poi le leve si avvicinano davanti al petto.', 573, 15, 779, 586],
  'pulley-basso': ["Pulley basso: seduto con le braccia distese verso il cavo, poi la maniglia arriva all'addome con il busto fermo.", 463, 117, 888, 486],
  'push-down': ['Push down ai cavi: in piedi con i gomiti piegati e fermi ai fianchi, poi gli avambracci scendono fino a distendere le braccia.', 519, 18, 829, 586],
  'rematore-appoggio': ['Rematore con petto in appoggio: petto sulla panca inclinata e braccia distese in basso, poi i manubri salgono verso i fianchi.', 461, 29, 887, 572],
  'russian-twist': ["Russian twist: seduto a terra con il busto inclinato indietro e un disco in mano, poi il busto ruota da un lato all'altro.", 461, 174, 890, 439],
  'shoulder-press': ['Shoulder press: seduto con le maniglie ai lati delle spalle, poi le braccia si distendono sopra la testa.', 474, 15, 877, 586],
  'sit-up-torsione': ['Sit-up con torsione: a terra con le ginocchia piegate e le mani alla testa, poi il busto sale e ruota verso un ginocchio alla volta.', 484, 138, 866, 463],
  'tricipiti-panca': ['Tricipiti alla panca: mani sulla panca e gambe distese in avanti, poi i gomiti si piegano e il corpo scende.', 462, 149, 889, 490],
};
/** Lato lungo e lato corto di ogni immagine, in pixel. */
export const LARGO = 900, ALTO = 600;
/** Esercizi che usano l'immagine di un altro. */
const COME = { 'push-down-corda': 'push-down' };

/** { file, alt, zona } oppure null se l'esercizio non ha un'immagine. */
export function disegno(id) {
  const n = Object.hasOwn(COME, id) ? COME[id] : id;
  if (!Object.hasOwn(DISEGNI, n)) return null;
  const [alt, ...zona] = DISEGNI[n];
  return { file: `app/esercizi/${n}.webp`, alt, zona };
}
export const conDisegno = Object.keys(DISEGNI);
