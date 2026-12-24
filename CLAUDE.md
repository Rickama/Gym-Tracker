# Gym Tracker

Web app in italiano per iPhone: allenamento, cardio, cibo e progressi. Si installa nella schermata Home e si pubblica con GitHub Pages dal ramo `main`. Testi, commenti e nomi nel codice sono in italiano.

## Struttura

Uso, percorsi e pubblicazione sono in [README.md](README.md). La parte 3D:

- `app/js/3d/palco.js`: unico punto usato dalle schermate; interruttori, un solo canvas e contesto WebGL, ritorno alla versione senza 3D.
- `app/js/3d/motore.js`: scene, gesti, ciclo di disegno.
- `app/js/3d/modelli.js`: attrezzi, shaker, corpo, materiali e lettere.
- `app/3d/`: Three.js e `corpo.json`, in locale, con le licenze.

## Regole fisse

- Non modificare `widget/` e `gym-tracker-v6.html`.
- Non perdere né alterare i dati salvati sull'iPhone (IndexedDB). I backup vecchi devono restare validi.
- Repository pubblico: nessun dato personale in codice, prove, screenshot o messaggi.
- Nessun framework, nessuna compilazione, nessuna risorsa da siti esterni.
- Non allentare la Content-Security-Policy di `index.html`: niente script in linea né importmap.
- Chiedere prima di aggiungere dipendenze o cambiare la struttura dei dati.
- Conservare i file di licenza.

## Scelte già fatte

- Gli allenamenti si chiamano solo "Allenamento A", "Allenamento B" e "Allenamento C", senza gruppi muscolari.
- Nessun suono, premio, timer di recupero o paragone sui kg.
- Nessun limite alle calorie.
- La grafica 3D si può sempre disattivare da Impostazioni (Attrezzi, Corpo, Shaker).

## A ogni modifica

1. In `sw.js` aggiornare `VERSIONE` e, se si aggiungono o tolgono file, l'elenco `FILE`.
2. Eseguire le prove, dalla cartella principale:

```bash
node --test app/test/unita.test.mjs
```

```bash
node app/test/e2e.mjs webkit cartella-immagini
```

   Se WebKit non è disponibile usare `chromium` e dirlo. `PROVA='^3D'` davanti al comando svolge solo le prove con quel nome. La cartella delle immagini va fuori dal repository.
3. Guardare gli screenshot a 375x667 e 390x844, con il 3D acceso e spento.

## Modo di lavorare

- Un ramo e una pull request per ogni modifica.
- Fare solo ciò che è richiesto e riferire l'esito reale delle prove, compreso ciò che non si è potuto verificare.
- Poi fermarsi e aspettare l'ok del proprietario prima di unire.
