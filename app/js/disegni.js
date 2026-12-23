// Disegni di riferimento degli esercizi: file in app/esercizi/, testo alternativo e zona da mostrare nella miniatura.
/** id: [testo alternativo, zona della posizione finale (sinistra, alto, destra, basso) sul foglio di 600 × 600]. crunch-plank mostra il disegno intero. */
const DISEGNI = {
  'abdominal-machine': ['Abdominal machine: seduto con la schiena appoggiata e le mani alla testa, poi il busto si piega in avanti.', 375, 192, 547, 459],
  affondi: ['Affondi con manubri: in piedi con i manubri lungo i fianchi, poi un passo avanti con il ginocchio dietro vicino a terra.', 296, 221, 550, 497],
  'alzate-frontali': ['Alzate frontali: in piedi con i manubri davanti alle cosce, poi le braccia tese salgono in avanti fino alle spalle, palmi verso il basso.', 331, 141, 548, 506],
  'alzate-laterali': ["Alzate laterali: in piedi con i manubri lungo i fianchi, poi le braccia si aprono di lato fino all'altezza delle spalle.", 255, 181, 584, 494],
  'calf-machine': ["Calf machine: in piedi sulla pedana con i talloni bassi, poi si sale sulle punte dei piedi.", 344, 140, 576, 508],
  'chest-press': ['Chest press: seduto con le maniglie vicino al petto, poi le braccia si distendono in avanti.', 304, 137, 507, 456],
  'croci-inverse': ['Croci inverse, vista frontale: petto sulla panca e manubri in basso, poi le braccia si aprono di lato.', 295, 223, 584, 400],
  'croci-manubri': ['Croci su panca, vista da dietro la testa: sdraiato con le braccia aperte, poi i manubri si avvicinano sopra il petto.', 376, 214, 503, 448],
  'crunch-plank': ['Due esercizi. Crunch: a terra con le ginocchia piegate, le spalle si sollevano. Plank: corpo dritto in appoggio su avambracci e punte dei piedi.', 60, 82, 516, 580],
  'curl-ez': ["Curl con bilanciere EZ: in piedi con il bilanciere alle cosce, poi i gomiti si piegano e lo portano verso le spalle, palmi verso l'alto.", 351, 141, 509, 506],
  'curl-inclinata': ["Curl su panca inclinata: busto appoggiato e braccia distese in basso, poi i gomiti si piegano e i manubri salgono, palmi verso l'alto.", 324, 176, 564, 472],
  'curl-inverso-ez': ['Curl inverso con bilanciere EZ: in piedi con il bilanciere alle cosce, poi i gomiti si piegano e lo sollevano, palmi verso il basso.', 389, 139, 500, 506],
  'curl-polsi': ["Curl dei polsi: seduto con gli avambracci sulle cosce e i polsi bassi, poi solo i polsi si piegano verso l'alto.", 331, 162, 519, 446],
  'dumbbell-squat': ['Squat con manubri: in piedi con i manubri lungo i fianchi, poi si scende piegando anche e ginocchia.', 340, 236, 519, 504],
  'estensioni-cavo': ['Estensioni al cavo sopra la testa: di spalle al cavo con i gomiti piegati e le mani dietro la testa, poi le braccia si distendono in alto e in avanti.', 296, 129, 538, 511],
  hammer: ["Curl a presa neutra: in piedi con i manubri lungo i fianchi, poi i gomiti si piegano con i palmi uno verso l'altro.", 351, 141, 509, 506],
  'lat-inversa': ['Lat machine a presa inversa: seduto con le braccia in alto sulla barra, poi la barra scende al petto, palmi verso di sé.', 371, 137, 549, 487],
  'leg-curl': ['Leg curl: a pancia in giù con le gambe distese, poi le ginocchia si piegano e i talloni salgono.', 350, 245, 589, 425],
  'leg-extension': ['Leg extension: seduto con le ginocchia piegate, poi le gambe si distendono in avanti.', 336, 160, 574, 459],
  'panca-inclinata': ['Distensioni su panca inclinata: sdraiato con il bilanciere vicino al petto, poi le braccia si distendono verso l\'alto.', 323, 124, 575, 471],
  'peck-deck': ['Peck deck: seduto con le braccia aperte sulle leve, poi le leve si avvicinano davanti al petto.', 381, 178, 518, 464],
  'pulley-basso': ["Pulley basso: seduto con le braccia distese verso il cavo, poi la maniglia arriva all'addome con il busto fermo.", 341, 162, 567, 475],
  'push-down': ['Push down ai cavi: in piedi con i gomiti piegati e fermi ai fianchi, poi gli avambracci scendono fino a distendere le braccia.', 371, 135, 550, 498],
  'rematore-appoggio': ['Rematore con petto in appoggio: petto sulla panca inclinata e braccia distese in basso, poi i manubri salgono verso i fianchi.', 292, 207, 543, 474],
  'russian-twist': ["Russian twist: seduto a terra con il busto inclinato indietro e un disco in mano, poi il busto ruota da un lato all'altro.", 323, 181, 574, 367],
  'shoulder-press': ['Shoulder press: seduto con le maniglie ai lati delle spalle, poi le braccia si distendono sopra la testa.', 333, 177, 566, 489],
  'sit-up-torsione': ['Sit-up con torsione: a terra con le ginocchia piegate, poi il busto sale e ruota verso un ginocchio alla volta.', 311, 236, 586, 367],
  'tricipiti-panca': ['Tricipiti alla panca: mani sulla panca e gambe distese in avanti, poi i gomiti si piegano e il corpo scende.', 286, 201, 589, 453],
};
/** Esercizi che usano il disegno di un altro. */
const COME = { 'push-down-corda': 'push-down' };

/** { file, alt, zona } oppure null se l'esercizio non ha un disegno. */
export function disegno(id) {
  const n = Object.hasOwn(COME, id) ? COME[id] : id;
  if (!Object.hasOwn(DISEGNI, n)) return null;
  const [alt, ...zona] = DISEGNI[n];
  return { file: `app/esercizi/${n}.svg`, alt, zona };
}
export const conDisegno = Object.keys(DISEGNI);
