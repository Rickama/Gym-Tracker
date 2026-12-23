# Gym Tracker

App web in italiano per allenamento, cardio, corsa, alimentazione e progressi. Si installa sulla schermata Home dell'iPhone e funziona anche senza rete. I dati restano solo sul telefono: nessun account, nessun server, nessuna statistica.

## Installazione

1. Apri con **Safari** `https://rickama.github.io/Gym-Tracker/`.
2. Tocca **Condividi**, poi **Aggiungi alla schermata Home**.
3. Apri l'app dalla nuova icona e inserisci lì i tuoi dati. Safari e l'app nella Home hanno archivi separati.

La vecchia icona continua ad aprire `gym-tracker-v6.html`, che resta come archivio.

## Uso

- **Oggi**: prossima seduta (A, B, C in sequenza), calorie e proteine rimaste, peso, minuti di cardio.
- **Allenamento**: seduta con carichi precedenti, suggerimenti da accettare o ignorare, storico, editor della scheda, PDF, cardio e corsa con importazione TCX, CSV e GPX.
- **Cibo**: diario con porzioni, unità o grammi, preferiti, pasti salvati, codice a barre e ricerca su Open Food Facts.
- **Progressi**: peso, misure, medie alimentari, forza, cardio.
- **Impostazioni** (icona in alto a destra): dati personali, obiettivi, backup.

**Attenzione:** rimuovere l'app dalla Home o cancellare i dati di Safari può eliminare tutto. Crea ogni tanto un backup da Impostazioni e salvalo su File.

I valori nutrizionali e i suggerimenti sono stime e non sostituiscono medico o dietista.

## Struttura

HTML, CSS e JavaScript a moduli, senza framework e senza compilazione: i file si pubblicano così come sono.

| Percorso | Contenuto |
|---|---|
| `index.html`, `manifest.webmanifest`, `sw.js` | pagina, installazione, uso offline e aggiornamenti |
| `app/js/scheda.js` | scheda precaricata, archivio Programma 3, sostituzioni |
| `app/js/progressione.js`, `nutrizione.js`, `cardio.js` | regole e calcoli, senza interfaccia |
| `app/js/db.js`, `stato.js`, `backup.js` | IndexedDB con versioni e migrazioni, stato, backup |
| `app/js/importa.js`, `off.js` | file di allenamento, Open Food Facts |
| `app/js/alimenti.js` | archivio degli alimenti comuni; fonti in `app/FONTI.md` |
| `app/js/viste/`, `ui.js`, `grafici.js` | schermate e componenti |
| `app/js/effetti.js` | animazioni brevi, spente con "Riduci movimento" |
| `app/js/muscoli.js` | icone dei gruppi muscolari, scelte dagli esercizi della seduta |
| `app/esercizi/`, `app/js/disegni.js` | disegni degli esercizi (il nome del file è l'id in `scheda.js`), testi alternativi e zona della miniatura |
| `app/css/temi.css`, `app/js/temi.js` | grafiche alternative; gli sfondi si rigenerano con `app/test/sfondi.py` |
| `app/js/viste/esercizio.js` | miniatura, foglio dell'esercizio, foto personali (solo in IndexedDB) |
| `app/grafica/` | carattere dei titoli e texture originali; sfondo, texture e icone si rigenerano con `app/test/texture.py` |
| `app/librerie/` | jsPDF e ZXing, in locale |
| `app/test/` | prove |
| `gym-tracker-v6.html`, `widget/` | vecchio tracker e immagini dei widget: non modificare |

## Pubblicare una modifica

Cambia `VERSIONE` in `sw.js` e, se aggiungi o togli file, aggiorna l'elenco `FILE`: senza questo passaggio gli iPhone continuano a usare la versione precedente. L'app mostra "Aggiornamento disponibile" e non si ricarica mai durante un allenamento.

Per cambiare la struttura dei dati aggiungi una funzione in coda a `MIGRAZIONI` in `app/js/db.js` e aumenta `VERSIONE_SCHEMA`.

## Prove

Servono Node 22 e, per il browser, Playwright (non è una dipendenza dell'app).

```bash
node --test app/test/unita.test.mjs
```

```bash
node app/test/e2e.mjs webkit
```
